import { prisma } from './prisma';
import { getSession } from './auth';

export async function logAudit(action: string, entity: string, entityId: string, meta?: any, clientId?: string) {
  const session = getSession();
  const cid = clientId || session?.clientId || undefined;
  const uid = session?.userId || undefined;
  await prisma.auditLog.create({ data: { action, entity, entityId, clientId: cid, userId: uid, meta } });
}
