import { prisma } from '~/lib/prisma';
import { requireAdmin } from '~/lib/rbac';

export default async function Audit() {
  requireAdmin();
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">Audit Logs</h1>
      <div className="card overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead><tr><th>Time</th><th>Action</th><th>Entity</th><th>ID</th><th>User</th><th>Client</th><th>Meta</th></tr></thead>
          <tbody>
            {logs.map(l => <tr key={l.id}><td>{new Date(l.createdAt).toLocaleString()}</td><td>{l.action}</td><td>{l.entity}</td><td>{l.entityId}</td><td>{l.userId || '-'}</td><td>{l.clientId || '-'}</td><td>{JSON.stringify(l.meta) || '-'}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
