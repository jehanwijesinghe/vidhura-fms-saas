import { NextResponse } from 'next/server';
import { getFile, ensureStorage } from '~/lib/storage';
import path from 'node:path';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Super tiny mime guesser
function mimeFromExt(ext: string) {
  switch (ext.toLowerCase()) {
    case '.png': return 'image/png';
    case '.jpg':
    case '.jpeg': return 'image/jpeg';
    case '.webp': return 'image/webp';
    case '.pdf': return 'application/pdf';
    default: return 'application/octet-stream';
  }
}

export async function GET(_req: Request, ctx: { params: { name: string[] } }) {
  ensureStorage();
  const rel = ctx.params.name.join('/'); // e.g. receipts/<clientId>/<uuid>.png
  const buf = getFile(rel);
  if (!buf) {
    return new NextResponse('Not found', { status: 404 });
  }
  const mime = mimeFromExt(path.extname(rel));
  // Wrap in Blob (BodyInit) so TS is happy
  const body = new Blob([new Uint8Array(buf)], { type: mime });
  return new NextResponse(body, { headers: { 'Content-Type': mime } });
}
