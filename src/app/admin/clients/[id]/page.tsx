import { prisma } from '~/lib/prisma';
import { requireAdmin } from '~/lib/rbac';
import { redirect } from 'next/navigation';
import { setFlash } from '~/lib/flash';

const CURRENCIES = ['LKR','USD','EUR','GBP','AUD','CAD','INR','SGD'];

export default async function ClientDetail({ params }: { params: { id: string } }) {
  requireAdmin();
  const client = await prisma.client.findUnique({ where: { id: params.id }, include: { users: true } });
  if (!client) return redirect('/admin/clients');

  async function saveConfig(formData: FormData) {
  'use server';
  try {
    const name = String(formData.get('name') || '');
    const factor = Number(formData.get('factor') || 1);
    const currency = String(formData.get('currency') || 'LKR');
    const brandPrimary = String(formData.get('brandPrimary') || '');
    const brandAccent = String(formData.get('brandAccent') || '');
    await prisma.client.update({ where: { id: client.id }, data: { name, revenueViewFactor: factor, currencyCode: currency, brandPrimary, brandAccent } });
    setFlash('success', 'Client settings saved');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to save settings');
  }
  redirect(`/admin/clients/${client.id}`);
}

async function uploadLogo(formData: FormData) {
  'use server';
  try {
    const file = formData.get('logo') as File | null;
    if (!file) throw new Error('No file selected');
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength > 1024*1024) throw new Error('Logo too large (max 1MB)');
    const base64 = Buffer.from(bytes).toString('base64');
    const dataUrl = `data:${file.type};base64,${base64}`;
    await prisma.client.update({ where: { id: client.id }, data: { logoBase64: dataUrl } });
    setFlash('success', 'Logo uploaded');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to upload logo');
  }
  redirect(`/admin/clients/${client.id}`);
}

async function addUser(formData: FormData) {
  'use server';
  try {
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const name = String(formData.get('name') || '').trim();
    const password = String(formData.get('password') || '');
    const role = String(formData.get('role') || 'CLIENT') as 'ADMIN'|'CLIENT'|'STAFF';
    if (!email || !password) throw new Error('Email & password required');
    const bcrypt = await import('bcryptjs');
    const hash = await bcrypt.hash(password, 10);
    await prisma.user.create({ data: { email, name, passwordHash: hash, role, clientId: role === 'ADMIN' ? null : client.id } });
    setFlash('success', 'User created');
  } catch (e: any) {
    setFlash('error', e?.message || 'Failed to create user');
  }
  redirect(`/admin/clients/${client.id}`);
}

  return (
    <div className="grid gap-6">
      <h1 className="text-xl font-semibold">{client.name}</h1>

      <div className="card grid md:grid-cols-3 gap-3 items-end">
        <form action={saveConfig} className="grid md:grid-cols-3 gap-3 md:col-span-2">
          <div><label className="text-sm">Name</label><input name="name" defaultValue={client.name} className="border rounded-lg px-3 py-2 w-full" /></div>
          <div><label className="text-sm">Revenue Factor</label><input name="factor" type="number" step="0.05" min="0" max="1" defaultValue={String(client.revenueViewFactor)} className="border rounded-lg px-3 py-2 w-full" /></div>
          <div><label className="text-sm">Currency</label><select name="currency" defaultValue={client.currencyCode} className="border rounded-lg px-3 py-2 w-full">{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></div>
          <div><label className="text-sm">Brand Primary</label><input name="brandPrimary" defaultValue={client.brandPrimary || ''} className="border rounded-lg px-3 py-2 w-full" placeholder="#4F46E5" /></div>
          <div><label className="text-sm">Brand Accent</label><input name="brandAccent" defaultValue={client.brandAccent || ''} className="border rounded-lg px-3 py-2 w-full" placeholder="#22C55E" /></div>
          <button className="bg-indigo-600 text-white rounded-lg px-4 py-2" type="submit">Save</button>
        </form>

        <form action={uploadLogo} className="grid gap-2">
          <label className="text-sm">Logo</label>
          <input type="file" name="logo" accept="image/*" className="border rounded-lg px-3 py-2 w-full" />
          {client.logoBase64 && <img src={client.logoBase64} alt="logo" className="h-14 w-auto border rounded" />}
          <button className="border rounded-lg px-4 py-2">Upload</button>
        </form>
      </div>

      <div className="card">
        <h2 className="font-medium mb-2">Users</h2>
        <table className="w-full border-collapse text-sm mb-4">
          <thead><tr><th className="text-left">Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>{client.users.map(u => <tr key={u.id}><td>{u.name || '-'}</td><td>{u.email}</td><td>{u.role}</td></tr>)}</tbody>
        </table>

        <h3 className="font-medium mb-2">Add User</h3>
        <form action={addUser} className="grid md:grid-cols-5 gap-3">
          <div><label className="text-sm">Email</label><input name="email" type="email" className="border rounded-lg px-3 py-2 w-full" required /></div>
          <div><label className="text-sm">Name</label><input name="name" className="border rounded-lg px-3 py-2 w-full" /></div>
          <div><label className="text-sm">Password</label><input name="password" type="password" className="border rounded-lg px-3 py-2 w-full" required /></div>
          <div>
            <label className="text-sm">Role</label>
            <select name="role" className="border rounded-lg px-3 py-2 w-full" defaultValue="CLIENT">
              <option>CLIENT</option>
              <option>STAFF</option>
              <option>ADMIN</option>
            </select>
          </div>
          <div className="flex items-end"><button className="border rounded-lg px-4 py-2">Create User</button></div>
        </form>
      </div>
    </div>
  );
}
