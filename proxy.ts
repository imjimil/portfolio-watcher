import { updateSession } from '@/lib/supabase/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow unauthenticated access to landing, login, signup, password reset, and auth pages
  if (
    pathname === '/' ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/auth') ||
    pathname === '/demo' ||
    pathname.startsWith('/demo/') ||
    (process.env.NODE_ENV !== 'production' && pathname.startsWith('/dev'))
  ) {
    return NextResponse.next();
  }

  // Demo mode: the sample portfolio runs entirely in the browser, so app pages (never /api) skip auth.
  if (request.cookies.get('pw_demo')?.value === '1' && !pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  // For all other routes, require authentication
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

