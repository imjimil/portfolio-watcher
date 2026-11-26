import { NextResponse, type NextRequest } from 'next/server';

export function GET(request: NextRequest) {
  const to = request.nextUrl.searchParams.get('to') === 'signup' ? '/signup' : '/';
  const res = NextResponse.redirect(new URL(to, request.url));
  res.cookies.delete('pw_demo');
  return res;
}
