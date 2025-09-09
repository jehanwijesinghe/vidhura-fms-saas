import Link from 'next/link';
import { prisma } from '~/lib/prisma';
import { requireAdmin } from '~/lib/rbac';
import { redirect } from 'next/navigation';
import { setFlash } from '~/lib/flash';

async function createClient(formData: FormData) {
  'use server';
  try {
    const name = String(formData.get('name') || '').trim();
    const currency = String(formData.get('currency') || 'LKR');
    const factor = Number(formData.get('factor') || 1);
    if (!name) throw new Error('Client name required');
    const client = await prisma.client.create({
      data: { name, currencyCode: currency, revenueViewFactor: factor, brandPrimary: '#4F46E5', brandAccent: '#22C55E' }
    });
    setFlash('success', 'Client created');
    redirect(`/admin/clients/${client.id}`);
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to create client');
    redirect('/admin/clients');
  }
}

export default async function Clients() {
  requireAdmin();
  const clients = await prisma.client.findMany({ orderBy: { createdAt: 'desc' } });
  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Clients</h1>
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">New Client</h2>
        <form action={createClient} className="grid md:grid-cols-4 gap-3">
          <div>
            <label className="text-sm">Name</label>
            <input className="border rounded-lg px-3 py-2 w-full" name="name" placeholder="ACME Pvt Ltd" required />
          </div>
          <div>
            <label className="text-sm">Currency</label>
            <select className="border rounded-lg px-3 py-2 w-full" name="currency" defaultValue="LKR">
              {['LKR','USD','EUR','GBP','AUD','CAD','INR','SGD'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm">Revenue Factor</label>
            <input className="border rounded-lg px-3 py-2 w-full" name="factor" type="number" step="0.05" min="0" max="1" defaultValue="1" />
          </div>
          <div className="flex items-end">
            <button className="bg-indigo-600 text-white rounded-lg px-4 py-2" type="submit">Create</button>
          </div>
        </form>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full border-collapse">
          <thead><tr><th className="text-left">Name</th><th>Currency</th><th>Factor</th><th></th></tr></thead>
          <tbody>
            {clients.map(c => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td className="text-center">{c.currencyCode}</td>
                <td className="text-center">{String(c.revenueViewFactor)}</td>
                <td className="text-right"><Link className="underline" href={`/admin/clients/${c.id}`}>Open</Link></td>
              </tr>
            ))}
            {clients.length === 0 && <tr><td colSpan={4} className="text-center text-slate-500 py-6">No clients yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
