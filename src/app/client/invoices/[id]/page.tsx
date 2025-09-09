import Link from 'next/link';
import { prisma } from '~/lib/prisma';
import { buildInvoicePdf } from '~/lib/pdf';
import { sendInvoiceEmail } from '~/lib/mail';
import { redirect } from 'next/navigation';
import { setFlash } from '~/lib/flash';

export default async function Invoice({ params }: { params: { id: string } }) {
  const sale = await prisma.sale.findUnique({ where: { id: params.id }, include: { items: { include: { product: true } }, client: true } });
  if (!sale) return <div className="card">Not found</div>;

  async function emailInvoice() {
  'use server';
  try {
    const pdf = await buildInvoicePdf(sale.id, 'a4');
    await sendInvoiceEmail('demo@customer.local', `Invoice ${sale.id}`, `<p>Please find your invoice attached.</p>`, { filename: `invoice-${sale.id}.pdf`, content: pdf });
    setFlash('success', 'Invoice emailed (check Mailhog)');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to email invoice');
  }
  redirect(`/client/invoices/${sale.id}`);
}


  return (
    <div className="grid gap-3">
      <h1 className="text-xl font-semibold">Invoice</h1>
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-slate-500">Invoice ID</div>
            <div className="font-medium">{sale.id}</div>
          </div>
          <div className="flex gap-2">
            <a className="border rounded-lg px-3 py-2" href={`/api/invoices/${sale.id}/pdf?template=a4`} target="_blank">PDF (A4)</a>
            <a className="border rounded-lg px-3 py-2" href={`/api/invoices/${sale.id}/pdf?template=thermal`} target="_blank">PDF (Thermal)</a>
            <form action={emailInvoice}><button className="bg-indigo-600 text-white rounded-lg px-3 py-2">Email</button></form>
          </div>
        </div>
        <table className="w-full border-collapse text-sm mt-4">
          <thead><tr><th className="text-left">Item</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead>
          <tbody>
            {sale.items.map(it => <tr key={it.id}><td>{it.product.name}</td><td>{it.quantity}</td><td>{Number(it.unitPrice).toFixed(2)}</td><td>{Number(it.lineTotal).toFixed(2)}</td></tr>)}
          </tbody>
        </table>
        <div className="mt-4 grid md:grid-cols-3 gap-2">
          <div></div><div></div>
          <div className="border rounded-xl p-3">
            <div className="flex justify-between"><span>Subtotal</span><span>{Number(sale.subtotal).toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Discount</span><span>{Number(sale.discount).toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Tax</span><span>{Number(sale.tax).toFixed(2)}</span></div>
            <div className="flex justify-between font-semibold"><span>Total</span><span>{Number(sale.total).toFixed(2)}</span></div>
          </div>
        </div>
      </div>
      <Link className="underline" href="/client/sales">Back to sales</Link>
    </div>
  );
}
