'use client';
import React from 'react';

export function Drawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className={"fixed inset-0 z-50 " + (open ? '' : 'pointer-events-none')}>
      <div className={"absolute inset-0 bg-black/30 transition " + (open ? 'opacity-100' : 'opacity-0')} onClick={onClose} />
      <div className={"absolute left-0 top-0 h-full w-72 bg-white shadow-xl transition-transform " + (open ? 'translate-x-0' : '-translate-x-full')}>
        {children}
      </div>
    </div>
  );
}
