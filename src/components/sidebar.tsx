import Link from 'next/link';
import { getSession } from '~/lib/auth';

export default function Sidebar() {
  const session = getSession();
  if (!session) return null;
  const isAdmin = session.role === 'ADMIN';
  return (
    <aside className="hidden md:block w-64 shrink-0">
      <nav className="sticky top-[72px] space-y-2">
        <NavItem href="/dashboard" label="Dashboard" />
        {isAdmin ? (
          <>
            <NavItem href="/admin/clients" label="Clients" />
            <NavItem href="/admin/audit" label="Audit Logs" />
          </>
        ) : (
          <>
            <NavItem href="/client/inventory" label="Inventory" />
            <NavItem href="/client/sales" label="Sales & Invoices" />
            <NavItem href="/client/expenses" label="Expenses" />
            <NavItem href="/client/reports" label="Reports" />
          </>
        )}
      </nav>
    </aside>
  );
}

function NavItem({ href, label }: { href: string; label: string }) {
  return <Link className="block px-3 py-2 rounded-lg hover:bg-slate-50" href={href}>{label}</Link>;
}
