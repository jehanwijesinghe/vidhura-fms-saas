// src/app/api/invoices/[id]/pdf/route.ts
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const { buildInvoicePdf } = await import('~/lib/pdf');

  const url = new URL(req.url);
  const tpl = url.searchParams.get('tpl') === 'thermal' ? 'thermal' : 'a4';

  // Could be Buffer | Uint8Array | ArrayBuffer — normalize
  const raw: unknown = await buildInvoicePdf(params.id, tpl as 'a4' | 'thermal');

  let incoming: Uint8Array;
  if (raw instanceof Uint8Array) {
    incoming = raw;
  } else if (raw instanceof ArrayBuffer) {
    incoming = new Uint8Array(raw);
  } else if (
    typeof raw === 'object' &&
    raw !== null &&
    'buffer' in (raw as any) &&
    'byteOffset' in (raw as any) &&
    'byteLength' in (raw as any)
  ) {
    // Handles Node Buffer / TypedArray-like
    const v = raw as { buffer: ArrayBufferLike; byteOffset: number; byteLength: number };
    incoming = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  } else {
    throw new Error('Unexpected PDF bytes type');
  }

  // ✅ COPY into a fresh ArrayBuffer-backed Uint8Array (no SharedArrayBuffer)
  const safe = new Uint8Array(incoming.length);
  safe.set(incoming);

  // Blob accepts ArrayBufferView with ArrayBuffer backing
  const body = new Blob([safe], { type: 'application/pdf' });

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename=invoice-${params.id}.pdf`,
    },
  });
}
