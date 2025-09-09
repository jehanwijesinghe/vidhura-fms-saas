import Link from 'next/link';
import { getSession } from '~/lib/auth';

export default function Home() {
  const session = getSession();
  if (session) return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">Welcome back</h1>
      <Link className="underline" href="/dashboard">Go to dashboard</Link>
    </div>
  );
  return (
    <div className="py-12">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-50 to-white border">
        <div className="p-10 md:p-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center text-xs px-3 py-1 rounded-full border bg-white shadow-sm mb-4">New • Multi-tenant finance</div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Vidhura Financial Management System</h1>
            <p className="mt-4 text-slate-600 text-lg">Inventory, sales, expenses, invoices, and reporting — in one dashboard for accountants and clients.</p>
            <div className="mt-6 flex gap-3">
              <Link href="/auth/sign-in" className="bg-indigo-600 text-white rounded-lg px-4 py-2">Sign in</Link>
              <a href="#features" className="border rounded-lg px-4 py-2">Explore features</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
