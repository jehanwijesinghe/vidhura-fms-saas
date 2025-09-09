'use client';
import React from 'react';
import { twMerge } from 'tailwind-merge';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} {...props} className={twMerge('border border-slate-200 rounded-lg px-3 py-2 w-full bg-white outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400', className)} />;
  }
);
