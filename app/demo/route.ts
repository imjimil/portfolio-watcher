import { NextResponse, type NextRequest } from 'next/server';

/** Enter the sample-portfolio demo: no account, everything stays in this browser tab. */
export function GET(request: NextRequest) {
  const res = NextResponse.redirect(new URL('/dashboard', request.url));
  res.cookies.set('pw_demo', '1', { path: '/', sameSite: 'lax', httpOnly: false, maxAge: 60 * 60 * 24 });
  return res;
}
