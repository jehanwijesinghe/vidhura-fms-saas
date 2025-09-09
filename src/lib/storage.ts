// src/lib/storage.ts
// Local file storage for dev/self-host: saves under public/uploads and returns a URL.
// Works on Node runtime (App Router server actions).

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

function guessExt(contentType: string | undefined, fallbackName?: string) {
  if (!contentType && fallbackName) {
    const ext = path.extname(fallbackName);
    if (ext) return ext.toLowerCase();
  }
  switch (contentType) {
    case 'image/png': return '.png';
    case 'image/jpeg': return '.jpg';
    case 'image/jpg': return '.jpg';
    case 'image/webp': return '.webp';
    case 'application/pdf': return '.pdf';
    default:
      if (fallbackName) {
        const ext = path.extname(fallbackName);
        if (ext) return ext.toLowerCase();
      }
      return '.bin';
  }
}

export async function putFileFromBlob(
  file: File,
  opts?: { prefix?: string } // e.g. { prefix: `receipts/${clientId}/` }
): Promise<{ url: string; filepath: string; contentType: string }> {
  const arrayBuf = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);

  const contentType = file.type || 'application/octet-stream';
  const ext = guessExt(contentType, (file as any).name as string | undefined);

  const relDir = path.posix.join('uploads', (opts?.prefix || '').replace(/^\/+/, ''));
  const relPath = path.posix.join(relDir, `${randomUUID()}${ext}`);

  const absPath = path.resolve(process.cwd(), 'public', relPath);
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, bytes);

  // Served statically by Next from /public
  const url = `/${relPath}`;
  return { url, filepath: absPath, contentType };
}
