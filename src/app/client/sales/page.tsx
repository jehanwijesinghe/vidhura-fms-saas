import Link from 'next/link';
import { prisma } from '~/lib/prisma';
import { getClientContext } from '~/lib/rbac';
import { redirect } from 'next/navigation';

// ... imports stay the same

export default async function Sales({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const ctx = getClientContext(searchParams as Record<string, string>);
  if (ctx.mode === 'ANON' || !ctx.clientId) redirect('/auth/sign-in');

  // ✅ Use the field that exists in your schema
  const sales = await prisma.sale.findMany({
    where: { clientId: ctx.clientId },
    orderBy: { date: 'desc' }, // <— change back to date
  });

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Sales</h1>
        <Link
          href="/client/sales/new"
          className="bg-indigo-600 text-white rounded-lg px-4 py-2"
        >
          New Sale
        </Link>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="text-left">Date</th>
              <th className="text-left">Customer</th>
              <th className="text-right">Total</th>
              <th className="text-left">Invoice</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id}>
                <td>{new Date(s.date as unknown as string).toLocaleString()}</td>
                <td>{s.customerName || '-'}</td>
                <td className="text-right">{Number(s.total).toFixed(2)}</td>
                <td>
                  <Link className="underline" href={`/client/invoices/${s.id}`}>
                    View
                  </Link>
                </td>
              </tr>
            ))}
            {sales.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center text-slate-500 py-6">
                  No sales yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
