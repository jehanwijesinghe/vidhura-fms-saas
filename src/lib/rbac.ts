import { getSession } from './auth';
import { redirect } from 'next/navigation';

export function requireAdmin() {
  const s = getSession();
  if (!s || s.role !== 'ADMIN') redirect('/auth/sign-in');
}

export function getClientContext(searchParams: Record<string, string>) {
  const s = getSession();
  if (!s) return { mode: 'ANON' as const, clientId: null };
  if (s.role === 'ADMIN') {
    const clientId = searchParams.clientId || s.clientId || null;
    return { mode: 'ADMIN' as const, clientId };
  }
  return { mode: s.role as 'CLIENT'|'STAFF', clientId: s.clientId || null };
}
