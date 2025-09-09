import { prisma } from '~/lib/prisma';

export default async function ClientBrand({ clientId }: { clientId: string }) {
  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) return null;
  return (
    <div className="inline-flex items-center gap-2">
      {client.logoBase64 && <img src={client.logoBase64} alt="logo" className="h-6 w-6 rounded border" />}
      <span className="text-sm text-slate-600">{client.name}</span>
    </div>
  );
}
