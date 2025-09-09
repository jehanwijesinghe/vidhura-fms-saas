import Link from 'next/link';
import { ThemeToggle } from './theme-toggle';
import { getSession } from '~/lib/auth';
import ClientBrand from './client-brand';

export default function Header() {
  const session = getSession();
  return (
    <header className="border-b bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 sticky top-0 z-10">
      <div className="container py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-semibold text-lg">Vidhura FMS</Link>
          {session?.clientId && <ClientBrand clientId={session.clientId} />}
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {session ? <Link className="text-sm underline" href="/auth/sign-out">Sign out</Link> : <Link className="text-sm underline" href="/auth/sign-in">Sign in</Link>}
        </div>
      </div>
    </header>
  );
}
