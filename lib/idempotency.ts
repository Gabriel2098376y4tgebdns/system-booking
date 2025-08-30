import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Use service role for idempotency operations
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export interface IdempotencyRecord {
  id: string;
  key: string;
  response_body: Record<string, unknown>;
  status_code: number;
  created_at: string;
  expires_at: string;
}

/**
 * Check if an idempotency key exists and return cached response
 * @param key - Unique idempotency key
 * @returns Cached response or null if not found/expired
 */
export async function getIdempotentResponse(key: string): Promise<{
  statusCode: number;
  body: Record<string, unknown>;
} | null> {
  try {
    const { data, error } = await supabase
      .from('idempotency_keys')
      .select('response_body, status_code, expires_at')
      .eq('key', key)
      .single();

    if (error || !data) {
      return null;
    }

    // Check if the record is expired
    const now = new Date();
    const expiresAt = new Date(data.expires_at);
    
    if (now > expiresAt) {
      // Clean up expired record
      await supabase
        .from('idempotency_keys')
        .delete()
        .eq('key', key);
      
      return null;
    }

    return {
      statusCode: data.status_code,
      body: data.response_body,
    };
  } catch (error) {
    console.error('Error checking idempotency key:', error);
    return null;
  }
}

/**
 * Store response for an idempotency key
 * @param key - Unique idempotency key
 * @param statusCode - HTTP status code
 * @param body - Response body
 * @param ttlMinutes - Time to live in minutes (default: 60)
 */
export async function storeIdempotentResponse(
  key: string,
  statusCode: number,
  body: Record<string, unknown>,
  ttlMinutes: number = 60
): Promise<void> {
  try {
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + ttlMinutes);

    const { error } = await supabase
      .from('idempotency_keys')
      .upsert({
        key,
        response_body: body,
        status_code: statusCode,
        expires_at: expiresAt.toISOString(),
      }, {
        onConflict: 'key'
      });

    if (error) {
      console.error('Error storing idempotency key:', error);
    }
  } catch (error) {
    console.error('Error storing idempotency response:', error);
  }
}

/**
 * Generate a deterministic idempotency key for booking requests
 * @param clinicId - Clinic ID
 * @param payload - Request payload
 * @returns Deterministic key based on request content
 */
export function generateBookingIdempotencyKey(
  clinicId: string,
  payload: {
    service_id: string;
    doctor_handle: string;
    start_time: string;
    patient: {
      cpf: string;
    };
  }
): string {
  // Create a deterministic key based on booking details
  const keyData = [
    'booking',
    clinicId,
    payload.service_id,
    payload.doctor_handle,
    payload.start_time,
    payload.patient.cpf.replace(/\D/g, ''), // Clean CPF
  ].join(':');

  // Use a simple hash function (in production, consider using crypto.createHash)
  let hash = 0;
  for (let i = 0; i < keyData.length; i++) {
    const char = keyData.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }

  return `booking_${Math.abs(hash).toString(16)}`;
}

/**
 * Generate a deterministic idempotency key for cancellation requests
 * @param clinicId - Clinic ID
 * @param cpf - Patient CPF
 * @returns Deterministic key for cancellation
 */
export function generateCancelIdempotencyKey(
  clinicId: string,
  cpf: string
): string {
  const keyData = [
    'cancel',
    clinicId,
    cpf.replace(/\D/g, ''), // Clean CPF
  ].join(':');

  let hash = 0;
  for (let i = 0; i < keyData.length; i++) {
    const char = keyData.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }

  return `cancel_${Math.abs(hash).toString(16)}`;
}

/**
 * Clean up expired idempotency keys (should be run periodically)
 */
export async function cleanupExpiredKeys(): Promise<number> {
  try {
    const now = new Date().toISOString();
    
    const { count, error } = await supabase
      .from('idempotency_keys')
      .delete()
      .lt('expires_at', now);

    if (error) {
      console.error('Error cleaning up expired keys:', error);
      return 0;
    }

    return count || 0;
  } catch (error) {
    console.error('Error during cleanup:', error);
    return 0;
  }
}

/**
 * Middleware wrapper for idempotent API endpoints
 * @param handler - The actual API handler function
 * @param getKey - Function to extract idempotency key from request
 * @returns Wrapped handler with idempotency support
 */
export function withIdempotency<T extends (...args: unknown[]) => Promise<Response>>(
  handler: T,
  getKey: (request: Request) => string | null
): T {
  return (async (...args: Parameters<T>): Promise<Response> => {
    const request = args[0] as Request;
    const idempotencyKey = getKey(request);

    // If no idempotency key provided, proceed normally
    if (!idempotencyKey) {
      return handler(...args);
    }

    // Check for existing response
    const cached = await getIdempotentResponse(idempotencyKey);
    if (cached) {
      return new Response(JSON.stringify(cached.body), {
        status: cached.statusCode,
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Replay': 'true',
        },
      });
    }

    // Execute handler and cache result
    const response = await handler(...args);
    
    // Only cache successful responses (2xx status codes)
    if (response.ok) {
      const body = await response.clone().json();
      await storeIdempotentResponse(idempotencyKey, response.status, body);
    }

    return response;
  }) as T;
}

/**
 * Extract idempotency key from request headers
 * @param request - HTTP request
 * @returns Idempotency key or null
 */
export function extractIdempotencyKey(request: Request): string | null {
  return request.headers.get('Idempotency-Key') || 
         request.headers.get('X-Idempotency-Key') ||
         null;
}
