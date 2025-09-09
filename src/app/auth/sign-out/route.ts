import { NextResponse } from 'next/server';

export async function GET() {
  const res = NextResponse.redirect(new URL('/', process.env.APP_BASE_URL || 'http://localhost:3000'));
  res.cookies.set('session', '', { httpOnly: true, sameSite: 'lax', secure: false, path: '/', maxAge: 0 });
  return res;
}
