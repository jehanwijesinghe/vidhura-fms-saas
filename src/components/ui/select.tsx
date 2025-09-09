'use client';
import React from 'react';
import { twMerge } from 'tailwind-merge';
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={twMerge('border border-slate-200 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-indigo-200', props.className)} />;
}
