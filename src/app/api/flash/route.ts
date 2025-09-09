import { NextResponse } from 'next/server';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  // Clear cookie immediately to avoid repeat toasts on navigation
  res.cookies.set('flash', '', { path: '/', maxAge: 0 });
  return res;
}
