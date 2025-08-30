import { NextRequest, NextResponse } from 'next/server';

// Simple in-memory rate limiting for development
// TODO: Replace with Redis or proper rate limiting service in production
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100');
const RATE_LIMIT_WINDOW = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'); // 15 minutes

function isRateLimited(identifier: string): boolean {
  const now = Date.now();
  const existing = rateLimitMap.get(identifier);

  if (!existing || now > existing.resetTime) {
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW,
    });
    return false;
  }

  if (existing.count >= RATE_LIMIT_MAX) {
    return true;
  }

  existing.count++;
  return false;
}

// Simple clinic slug validation for development
function validateClinicSlugDev(slug: string): boolean {
  // In development, allow any slug for testing
  if (process.env.NODE_ENV === 'development') {
    return true;
  }
  
  // In production, you would validate against your database
  // const validSlugs = ['clinica-exemplo', 'clinica-teste'];
  // return validSlugs.includes(slug);
  return true;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rate limiting for public API routes
  if (pathname.startsWith('/api/public/')) {
    const clientIP = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const identifier = `${clientIP}:${pathname}`;

    if (isRateLimited(identifier)) {
      return new NextResponse(
        JSON.stringify({ error: 'Too Many Requests' }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': Math.ceil(RATE_LIMIT_WINDOW / 1000).toString(),
          },
        }
      );
    }
  }

  // Tenant validation for clinic routes
  if (pathname.startsWith('/c/') || pathname.startsWith('/api/public/c/')) {
    const segments = pathname.split('/');
    const slugIndex = segments.indexOf('c') + 1;
    const slug = segments[slugIndex];

    if (!slug) {
      return new NextResponse(
        JSON.stringify({ error: 'Clinic not found' }),
        {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Use development validation for now
    const isValidSlug = validateClinicSlugDev(slug);
    
    if (!isValidSlug) {
      if (pathname.startsWith('/api/')) {
        return new NextResponse(
          JSON.stringify({ error: 'Clinic not found' }),
          {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      } else {
        // Redirect to a 404 page for web routes
        return NextResponse.redirect(new URL('/404', request.url));
      }
    }

    // Add clinic slug to headers for API routes
    if (pathname.startsWith('/api/public/c/')) {
      const response = NextResponse.next();
      response.headers.set('x-clinic-slug', slug);
      return response;
    }
  }

  // Admin routes protection (basic check)
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/clinic/')) {
    // TODO: Add proper authentication check here
    // For now, just pass through - auth will be handled by Supabase RLS
    const response = NextResponse.next();
    response.headers.set('x-admin-route', 'true');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/api/public/:path*',
    '/api/clinic/:path*',
    '/c/:path*',
    '/admin/:path*',
  ],
};
