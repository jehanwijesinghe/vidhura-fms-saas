import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from './prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export type Session = { userId: string; role: 'ADMIN'|'CLIENT'|'STAFF'; clientId?: string } | null;

export function getSession(): Session {
  const c = cookies().get('session')?.value;
  if (!c) return null;
  try {
    const data = jwt.verify(c, JWT_SECRET) as any;
    return { userId: data.userId, role: data.role, clientId: data.clientId };
  } catch {
    return null;
  }
}

export async function signIn(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return null;
  const bcrypt = await import('bcryptjs');
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  const token = jwt.sign({ userId: user.id, role: user.role, clientId: user.clientId }, JWT_SECRET, { expiresIn: '7d' });
  return token;
}
