import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Use service role for rate limiting operations
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: Date;
  total: number;
}

export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  keyGenerator: (request: Request) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

/**
 * Check rate limit for a given key
 * @param key - Unique identifier for the rate limit bucket
 * @param config - Rate limit configuration
 * @returns Rate limit result
 */
export async function checkRateLimit(
  key: string,
  config: Pick<RateLimitConfig, 'windowMs' | 'maxRequests'>
): Promise<RateLimitResult> {
  try {
    const now = new Date();
    const windowStart = new Date(now.getTime() - config.windowMs);

    // Get current count within the window
    const { count, error } = await supabase
      .from('rate_limits')
      .select('*', { count: 'exact', head: true })
      .eq('key', key)
      .gte('created_at', windowStart.toISOString());

    if (error) {
      console.error('Error checking rate limit:', error);
      // Fail open - allow request if we can't check rate limit
      return {
        allowed: true,
        remaining: config.maxRequests - 1,
        resetTime: new Date(now.getTime() + config.windowMs),
        total: config.maxRequests,
      };
    }

    const currentCount = count || 0;
    const allowed = currentCount < config.maxRequests;
    const remaining = Math.max(0, config.maxRequests - currentCount - 1);
    const resetTime = new Date(now.getTime() + config.windowMs);

    return {
      allowed,
      remaining,
      resetTime,
      total: config.maxRequests,
    };
  } catch (error) {
    console.error('Rate limit check failed:', error);
    // Fail open
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetTime: new Date(Date.now() + config.windowMs),
      total: config.maxRequests,
    };
  }
}

/**
 * Record a request for rate limiting
 * @param key - Unique identifier for the rate limit bucket
 * @param metadata - Optional metadata about the request
 */
export async function recordRequest(
  key: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  try {
    const { error } = await supabase
      .from('rate_limits')
      .insert({
        key,
        metadata: metadata || {},
        created_at: new Date().toISOString(),
      });

    if (error) {
      console.error('Error recording rate limit:', error);
    }
  } catch (error) {
    console.error('Failed to record request:', error);
  }
}

/**
 * Clean up old rate limit records
 * @param olderThanMs - Remove records older than this many milliseconds
 */
export async function cleanupRateLimits(olderThanMs: number = 86400000): Promise<number> {
  try {
    const cutoff = new Date(Date.now() - olderThanMs);
    
    const { count, error } = await supabase
      .from('rate_limits')
      .delete()
      .lt('created_at', cutoff.toISOString());

    if (error) {
      console.error('Error cleaning up rate limits:', error);
      return 0;
    }

    return count || 0;
  } catch (error) {
    console.error('Cleanup failed:', error);
    return 0;
  }
}

/**
 * Create a rate limiting middleware wrapper
 * @param config - Rate limit configuration
 * @returns Middleware function
 */
export function createRateLimit(config: RateLimitConfig) {
  return async function rateLimitMiddleware(
    request: Request,
    handler: () => Promise<Response>
  ): Promise<Response> {
    const key = config.keyGenerator(request);
    
    // Check rate limit
    const result = await checkRateLimit(key, config);
    
    if (!result.allowed) {
      return new Response(
        JSON.stringify({
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.',
          data: {
            remaining: result.remaining,
            resetTime: result.resetTime.toISOString(),
            total: result.total,
          },
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': result.total.toString(),
            'X-RateLimit-Remaining': result.remaining.toString(),
            'X-RateLimit-Reset': Math.ceil(result.resetTime.getTime() / 1000).toString(),
            'Retry-After': Math.ceil(config.windowMs / 1000).toString(),
          },
        }
      );
    }

    // Record the request
    await recordRequest(key, {
      userAgent: request.headers.get('user-agent'),
      path: new URL(request.url).pathname,
    });

    // Execute the handler
    const response = await handler();

    // Add rate limit headers to successful responses
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: {
        ...Object.fromEntries(response.headers),
        'X-RateLimit-Limit': result.total.toString(),
        'X-RateLimit-Remaining': result.remaining.toString(),
        'X-RateLimit-Reset': Math.ceil(result.resetTime.getTime() / 1000).toString(),
      },
    });
  };
}

/**
 * Generate rate limit key based on IP address
 * @param request - HTTP request
 * @returns Rate limit key
 */
export function generateIPBasedKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : 
             request.headers.get('x-real-ip') || 
             'unknown';
  
  return `ip:${ip}`;
}

/**
 * Generate rate limit key based on clinic slug and IP
 * @param request - HTTP request
 * @param clinicSlug - Clinic slug from URL
 * @returns Rate limit key
 */
export function generateClinicIPKey(request: Request, clinicSlug: string): string {
  const ip = generateIPBasedKey(request).split(':')[1];
  return `clinic:${clinicSlug}:ip:${ip}`;
}

/**
 * Generate rate limit key based on CPF (for patient-specific limits)
 * @param cpf - Patient CPF
 * @returns Rate limit key
 */
export function generateCPFBasedKey(cpf: string): string {
  const cleanCPF = cpf.replace(/\D/g, '');
  return `cpf:${cleanCPF}`;
}

// Common rate limit configurations
export const RATE_LIMITS = {
  // General API rate limit: 60 requests per minute
  API_GENERAL: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 60,
  },
  
  // Booking API: 10 bookings per hour per CPF
  BOOKING_PER_CPF: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 10,
  },
  
  // Slot checking: 30 requests per minute per IP
  SLOTS_PER_IP: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30,
  },
  
  // Cancellation: 5 cancellations per hour per CPF
  CANCEL_PER_CPF: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 5,
  },
} as const;
