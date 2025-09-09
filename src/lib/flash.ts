import { cookies } from 'next/headers';

type Flash = { type: 'success'|'error'|'info'|'warning'; message: string };

export function setFlash(type: Flash['type'], message: string) {
  // Short-lived cookie; cleared after we show it
  cookies().set('flash', JSON.stringify({ type, message }), { path: '/', httpOnly: false, maxAge: 60 });
}
