'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';

type Flash = { type: 'success' | 'error' | 'info' | 'warning'; message: string };

export default function FlashToaster({ flashRaw }: { flashRaw: string | null }) {
  useEffect(() => {
    if (!flashRaw) return;

    let flash: Flash | null = null;
    try {
      flash = JSON.parse(flashRaw);
    } catch {
      // ignore bad payloads
    }

    if (flash && flash.message) {
      const fn =
        flash.type === 'success'
          ? toast.success
          : flash.type === 'error'
          ? toast.error
          : flash.type === 'warning'
          ? toast.warning
          : toast.info;

      fn(flash.message);

      // clear it so it doesn't repeat
      fetch('/api/flash/clear', { method: 'POST' }).catch(() => {});
    }
  }, [flashRaw]);

  return null;
}
