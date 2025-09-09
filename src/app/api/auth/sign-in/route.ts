import { NextRequest, NextResponse } from 'next/server';
import { signIn } from '~/lib/auth';

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  const token = await signIn(email, password);
  if (!token) return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set('session', token, { httpOnly: true, sameSite: 'lax', secure: false, path: '/' });
  return res;
}
