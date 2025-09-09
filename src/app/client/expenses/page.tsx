import { prisma } from '~/lib/prisma';
import { getClientContext } from '~/lib/rbac';
import { redirect } from 'next/navigation';
import { setFlash } from '~/lib/flash';
import { saveFile, ensureStorage } from '~/lib/storage';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import Link from 'next/link';

// tiny helper to choose an extension from content-type or original name
function pickExt(file: File) {
  const name = (file as any).name as string | undefined;
  const fromName = name ? path.extname(name).toLowerCase() : '';
  if (fromName) return fromName;
  switch (file.type) {
    case 'image/png': return '.png';
    case 'image/jpeg':
    case 'image/jpg': return '.jpg';
    case 'image/webp': return '.webp';
    case 'application/pdf': return '.pdf';
    default: return '.bin';
  }
}

async function createExpense(formData: FormData) {
  'use server';
  try {
    const clientId = String(formData.get('clientId') || '');
    const category = String(formData.get('category') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const amount = Number(formData.get('amount') || 0);
    const file = formData.get('receipt') as File | null;

    if (!clientId) throw new Error('Missing client');
    if (!category) throw new Error('Category is required');
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Amount must be greater than 0');

    let receiptUrl: string | null = null;
    if (file && file.size > 0) {
      if (file.size > 8 * 1024 * 1024) throw new Error('Receipt is too large (max 8MB)');
      ensureStorage();
      const ext = pickExt(file);
      const relPath = path.posix.join('receipts', clientId, `${randomUUID()}${ext}`);
      const buf = Buffer.from(await file.arrayBuffer());
      saveFile(buf, relPath);                       // saves to ./uploads/<relPath>
      receiptUrl = relPath;                         // store relative path in DB
    }

    await prisma.expense.create({
      data: {
        clientId,
        category,
        description: description || null,
        amount,
        date: new Date(),          // your schema uses `date`
        receiptUrl,                // your schema uses `receiptUrl`
      },
    });

    setFlash('success', 'Expense added');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to add expense');
  }
  redirect('/client/expenses');
}

async function deleteExpense(formData: FormData) {
  'use server';
  try {
    const id = String(formData.get('id') || '');
    if (!id) throw new Error('Missing expense id');
    await prisma.expense.update({
      where: { id },
      data: { deletedAt: new Date() },   // if your schema has soft delete
    });
    setFlash('success', 'Expense removed');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to remove expense');
  }
  redirect('/client/expenses');
}

export default async function Expenses({ searchParams }: { searchParams?: Record<string, string> }) {
  const ctx = getClientContext((searchParams || {}) as Record<string, string>);
  if (ctx.mode === 'ANON' || !ctx.clientId) redirect('/auth/sign-in');

  const expenses = await prisma.expense.findMany({
    where: { clientId: ctx.clientId, deletedAt: null as any }, // remove deletedAt if you don't have it
    orderBy: { date: 'desc' },                                 // your schema has `date`
  });

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Expenses</h1>
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Add Expense</h2>
        {/* IMPORTANT: do NOT set method/encType with server actions */}
        <form action={createExpense} className="grid md:grid-cols-5 gap-3">
          <input type="hidden" name="clientId" value={ctx.clientId!} />
          <div className="md:col-span-1">
            <label className="text-sm">Category</label>
            <input name="category" className="border rounded-lg px-3 py-2 w-full" placeholder="Transport" required />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm">Description</label>
            <input name="description" className="border rounded-lg px-3 py-2 w-full" placeholder="Delivery to customer" />
          </div>
          <div className="md:col-span-1">
            <label className="text-sm">Amount</label>
            <input name="amount" type="number" step="0.01" min="0.01" className="border rounded-lg px-3 py-2 w-full" required />
          </div>
          <div className="md:col-span-1">
            <label className="text-sm">Receipt (optional)</label>
            <input name="receipt" type="file" accept="image/*,application/pdf" className="border rounded-lg px-3 py-2 w-full" />
          </div>
          <div className="md:col-span-5 flex items-center gap-3">
            <button className="bg-indigo-600 text-white rounded-lg px-4 py-2" type="submit">Save</button>
          </div>
        </form>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="text-left">Date</th>
              <th className="text-left">Category</th>
              <th className="text-left">Description</th>
              <th className="text-right">Amount</th>
              <th className="text-left">Receipt</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id}>
                <td>{new Date((e as any).date ?? Date.now()).toLocaleString()}</td>
                <td>{e.category}</td>
                <td>{e.description || '-'}</td>
                <td className="text-right">{Number(e.amount).toFixed(2)}</td>
                <td>
                  {(e as any).receiptUrl ? (
                    <Link className="underline" href={`/api/files/${(e as any).receiptUrl}`} target="_blank">
                      View
                    </Link>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="text-right">
                  <form action={deleteExpense} className="inline">
                    <input type="hidden" name="id" value={e.id} />
                    <button className="underline text-red-600">Remove</button>
                  </form>
                </td>
              </tr>
            ))}
            {expenses.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-slate-500 py-6">No expenses yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
