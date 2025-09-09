import { getSession } from '~/lib/auth';
import Link from 'next/link';

export default function Dashboard() {
  const s = getSession();
  if (!s) return <div className="card">Please <Link href="/auth/sign-in" className="underline">sign in</Link>.</div>;
  const isAdmin = s.role === 'ADMIN';
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      {isAdmin ? (
        <div className="grid md:grid-cols-2 gap-4">
          <Link className="card hover:shadow-md transition" href="/admin/clients">Manage Clients →</Link>
          <Link className="card hover:shadow-md transition" href="/admin/audit">Audit Logs →</Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          <Link className="card hover:shadow-md transition" href="/client/inventory">Inventory →</Link>
          <Link className="card hover:shadow-md transition" href="/client/sales">Sales & Invoices →</Link>
          <Link className="card hover:shadow-md transition" href="/client/expenses">Expenses →</Link>
          <Link className="card hover:shadow-md transition" href="/client/reports">Reports →</Link>
        </div>
      )}
    </div>
  );
}
