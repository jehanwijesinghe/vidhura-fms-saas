import { prisma } from '~/lib/prisma';
import { getClientContext } from '~/lib/rbac';
import { redirect } from 'next/navigation';
import { RevenueTrend, CategoryBreakdown, TopProducts } from '~/components/charts/revenue';

export default async function Reports({ searchParams }: { searchParams: { [k: string]: string } }) {
  const ctx = getClientContext(searchParams);
  if (ctx.mode === 'ANON' || !ctx.clientId) redirect('/auth/sign-in');

  const client = await prisma.client.findUnique({ where: { id: ctx.clientId! } });

  const sales = await prisma.sale.findMany({ where: { clientId: ctx.clientId }, orderBy: { date: 'asc' }, include: { items: { include: { product: true } } } });
  const expenses = await prisma.expense.findMany({ where: { clientId: ctx.clientId }, orderBy: { date: 'asc' } });

  const factor = Number(client?.revenueViewFactor || 1);
  const day = (d: Date) => d.toISOString().slice(0,10);
  const map = new Map<string, { revenue: number; expenses: number }>();
  for (const s of sales) {
    const k = day(s.date); const v = map.get(k) || { revenue: 0, expenses: 0 };
    v.revenue += Number(s.total) * factor; map.set(k, v);
  }
  for (const e of expenses) {
    const k = day(e.date); const v = map.get(k) || { revenue: 0, expenses: 0 };
    v.expenses += Number(e.amount); map.set(k, v);
  }
  const trend = Array.from(map.entries()).sort(([a],[b]) => a.localeCompare(b)).map(([date, v]) => ({ date, revenue: +v.revenue.toFixed(2), expenses: +v.expenses.toFixed(2), profit: +(v.revenue - v.expenses).toFixed(2) }));

  const byCat = new Map<string, number>();
  for (const e of expenses) byCat.set(e.category, (byCat.get(e.category) || 0) + Number(e.amount));
  const breakdown = Array.from(byCat.entries()).map(([category, value]) => ({ category, value }));

  const byProduct = new Map<string, number>();
  for (const s of sales) for (const it of s.items) byProduct.set(it.product.name, (byProduct.get(it.product.name) || 0) + Number(it.lineTotal));
  const top = Array.from(byProduct.entries()).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,total])=>({ name, total }));

  return (
    <div className="grid gap-6">
      <h1 className="text-xl font-semibold">Reports</h1>
      <div className="card"><div className="text-sm text-slate-600 mb-2">Revenue vs Expenses vs Profit</div><RevenueTrend data={trend} /></div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="card"><div className="text-sm text-slate-600 mb-2">Expense Breakdown</div><CategoryBreakdown data={breakdown} /></div>
        <div className="card"><div className="text-sm text-slate-600 mb-2">Top Products</div><TopProducts data={top} /></div>
      </div>
    </div>
  );
}
