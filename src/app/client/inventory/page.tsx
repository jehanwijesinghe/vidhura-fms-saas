import { prisma } from '~/lib/prisma';
import { getClientContext } from '~/lib/rbac';
import { redirect } from 'next/navigation';
import { setFlash } from '~/lib/flash';

async function createProduct(formData: FormData) {
  'use server';
  try {
    const clientId = String(formData.get('clientId'));
    const name = String(formData.get('name') || '').trim();
    const sku = String(formData.get('sku') || '').trim() || null;
    const unitPrice = Number(formData.get('unitPrice') || 0);
    if (!clientId || !name || !Number.isFinite(unitPrice)) throw new Error('Invalid product');
    await prisma.product.create({ data: { clientId, name, sku, unitPrice } });
    setFlash('success', 'Product created');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to create product');
  }
  redirect('/client/inventory');
}

async function stockIn(formData: FormData) {
  'use server';
  try {
    const clientId = String(formData.get('clientId'));
    const productId = String(formData.get('productId'));
    const quantity = Number(formData.get('quantity') || 0);
    if (!clientId || !productId || !Number.isInteger(quantity) || quantity <= 0) throw new Error('Invalid stock in');
    await prisma.stockMovement.create({ data: { clientId, productId, type: 'IN', quantity, note: 'Manual stock-in' } });
    setFlash('success', 'Stock updated');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to stock in');
  }
  redirect('/client/inventory');
}

async function archiveProduct(formData: FormData) {
  'use server';
  try {
    const id = String(formData.get('productId'));
    await prisma.product.update({ where: { id }, data: { isArchived: true, deletedAt: new Date() } });
    setFlash('success', 'Product archived');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to archive product');
  }
  redirect('/client/inventory');
}

async function unarchiveProduct(formData: FormData) {
  'use server';
  try {
    const id = String(formData.get('productId'));
    await prisma.product.update({ where: { id }, data: { isArchived: false, deletedAt: null } });
    setFlash('success', 'Product unarchived');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to unarchive product');
  }
  redirect('/client/inventory');
}

export default async function Inventory({ searchParams }: { searchParams: Record<string, string> }) {
  const ctx = getClientContext(searchParams);
  if (ctx.mode === 'ANON' || !ctx.clientId) redirect('/auth/sign-in');

  const products = await prisma.product.findMany({
    where: { clientId: ctx.clientId },
    orderBy: { createdAt: 'desc' }
  });

  // FIX: compute stock as a plain object (no Object.fromEntries on a non-iterable)
  const grouped = await prisma.stockMovement.groupBy({
    by: ['productId', 'type'],
    where: { clientId: ctx.clientId },
    _sum: { quantity: true }
  });
  const stock: Record<string, number> = grouped.reduce((m, r) => {
    const q = r._sum.quantity || 0;
    m[r.productId] = (m[r.productId] || 0) + (r.type === 'IN' ? q : -q);
    return m;
  }, {} as Record<string, number>);

  return (
    <div className="grid gap-6">
      <h1 className="text-xl font-semibold">Inventory</h1>

      {/* Quick add product */}
      <div className="card">
        <h2 className="font-medium mb-3">Add Product</h2>
        <form action={createProduct} className="grid md:grid-cols-4 gap-3">
          <input type="hidden" name="clientId" value={ctx.clientId!} />
          <div>
            <label className="text-sm">Name</label>
            <input className="border rounded-lg px-3 py-2 w-full" name="name" placeholder="Blue Pen" required />
          </div>
          <div>
            <label className="text-sm">SKU</label>
            <input className="border rounded-lg px-3 py-2 w-full" name="sku" placeholder="BP-01" />
          </div>
          <div>
            <label className="text-sm">Unit Price</label>
            <input className="border rounded-lg px-3 py-2 w-full" name="unitPrice" type="number" step="0.01" placeholder="0.00" required />
          </div>
          <div className="flex items-end">
            <button className="bg-indigo-600 text-white rounded-lg px-4 py-2" type="submit">Create</button>
          </div>
        </form>
      </div>

      {/* Quick stock-in */}
      <div className="card">
        <h2 className="font-medium mb-3">Stock In</h2>
        <form action={stockIn} className="grid md:grid-cols-4 gap-3">
          <input type="hidden" name="clientId" value={ctx.clientId!} />
          <div className="md:col-span-2">
            <label className="text-sm">Product</label>
            <select className="border rounded-lg px-3 py-2 w-full" name="productId" required>
              {products.filter(p => !p.isArchived).map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm">Quantity</label>
            <input className="border rounded-lg px-3 py-2 w-full" name="quantity" type="number" min="1" defaultValue="1" required />
          </div>
          <div className="flex items-end">
            <button className="border rounded-lg px-4 py-2" type="submit">Add</button>
          </div>
        </form>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="text-left">Name</th>
              <th>SKU</th>
              <th>Unit Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td className="text-center">{p.sku || '-'}</td>
                <td className="text-center">{Number(p.unitPrice).toFixed(2)}</td>
                <td className="text-center">{stock[p.id] ?? 0}</td>
                <td className="text-center">{p.isArchived ? 'Archived' : 'Active'}</td>
                <td className="text-right">
                  {p.isArchived ? (
                    <form action={unarchiveProduct} className="inline">
                      <input type="hidden" name="productId" value={p.id} />
                      <button className="underline">Unarchive</button>
                    </form>
                  ) : (
                    <form action={archiveProduct} className="inline">
                      <input type="hidden" name="productId" value={p.id} />
                      <button className="underline">Archive</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan={6} className="text-center text-slate-500 py-6">No products yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
