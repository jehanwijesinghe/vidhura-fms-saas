import { prisma } from '~/lib/prisma';
import { getClientContext } from '~/lib/rbac';
import { redirect } from 'next/navigation';
import { setFlash } from '~/lib/flash';

// --- Server Action: create sale, items, stock OUT, then redirect ---
async function createSale(formData: FormData) {
  'use server';
  try {
    const clientId = String(formData.get('clientId') || '');
    const customerName = String(formData.get('customerName') || '').trim();

    if (!clientId) throw new Error('Missing client');

    // Collect up to 5 lines (productId_i, qty_i)
    const lines: { productId: string; qty: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const pid = String(formData.get(`productId_${i}`) || '');
      const qty = Number(formData.get(`qty_${i}`) || 0);
      if (pid && Number.isFinite(qty) && qty > 0) lines.push({ productId: pid, qty });
    }
    if (lines.length === 0) throw new Error('Add at least one line item');

    const discount = Number(formData.get('discount') || 0) || 0;
    const tax = Number(formData.get('tax') || 0) || 0;

    // Load product prices on the server (authoritative)
    const ids = [...new Set(lines.map(l => l.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: ids }, clientId }
    });
    const byId = new Map(products.map(p => [p.id, p]));

    // Build totals
    let subtotal = 0;
    const itemsData = lines.map(l => {
      const p = byId.get(l.productId);
      if (!p) throw new Error('Invalid product');
      const unitPrice = Number(p.unitPrice);
      const lineTotal = unitPrice * l.qty;
      subtotal += lineTotal;
      return { productId: l.productId, quantity: l.qty, unitPrice, lineTotal };
    });
    const total = subtotal - discount + tax;

    // Create sale + items and write stock OUT
    const sale = await prisma.$transaction(async (tx) => {
      const s = await tx.sale.create({
        data: {
          clientId,
          customerName: customerName || null,
          subtotal,
          discount,
          tax,
          total,
          items: { create: itemsData }
        }
      });

      // stock OUT per line
      await tx.stockMovement.createMany({
        data: itemsData.map(it => ({
          clientId,
          productId: it.productId,
          type: 'OUT',
          quantity: it.quantity,
          note: `Sale ${s.id}`
        }))
      });

      return s;
    });

    setFlash('success', 'Sale created');
    // Go to invoice view for this sale (or back to sales list if you prefer)
    redirect(`/client/invoices/${sale.id}`);
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to create sale');
    redirect('/client/sales/new');
  }
}

export default async function NewSalePage({ searchParams }: { searchParams: Record<string, string> }) {
  const ctx = getClientContext(searchParams);
  if (ctx.mode === 'ANON' || !ctx.clientId) redirect('/auth/sign-in');

  const products = await prisma.product.findMany({
    where: { clientId: ctx.clientId, isArchived: false },
    orderBy: { name: 'asc' }
  });

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">New Sale</h1>
      </div>

      <form action={createSale} className="card grid gap-4">
        <input type="hidden" name="clientId" value={ctx.clientId!} />

        <div className="grid md:grid-cols-3 gap-3">
          <div>
            <label className="text-sm">Customer</label>
            <input name="customerName" className="border rounded-lg px-3 py-2 w-full" placeholder="Walk-in" />
          </div>
          <div>
            <label className="text-sm">Discount (amount)</label>
            <input name="discount" type="number" step="0.01" min="0" defaultValue="0" className="border rounded-lg px-3 py-2 w-full" />
          </div>
          <div>
            <label className="text-sm">Tax (amount)</label>
            <input name="tax" type="number" step="0.01" min="0" defaultValue="0" className="border rounded-lg px-3 py-2 w-full" />
          </div>
        </div>

        {/* Up to 5 lines (simple, server-friendly) */}
        <div className="grid gap-3">
          <h2 className="font-medium">Items</h2>
          {[0,1,2,3,4].map(i => (
            <div key={i} className="grid md:grid-cols-3 gap-3">
              <div>
                <label className="text-sm">Product</label>
                <select name={`productId_${i}`} className="border rounded-lg px-3 py-2 w-full" defaultValue="">
                  <option value="">— Select —</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm">Quantity</label>
                <input name={`qty_${i}`} type="number" min="0" defaultValue="0" className="border rounded-lg px-3 py-2 w-full" />
              </div>
              <div className="flex items-end">
                <span className="text-xs text-slate-500">Unit price auto from product</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button className="bg-indigo-600 text-white rounded-lg px-4 py-2" type="submit">Create Sale</button>
          <a href="/client/sales" className="border rounded-lg px-4 py-2">Cancel</a>
        </div>
      </form>
    </div>
  );
}
