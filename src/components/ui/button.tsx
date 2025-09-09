'use client';
import React from 'react';
import { twMerge } from 'tailwind-merge';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Btn(
  { className, variant='default', size='md', ...props }, ref
) {
  const v = {
    default: 'bg-white border border-slate-200 text-slate-700 hover:shadow',
    primary: 'bg-indigo-600 text-white hover:brightness-110',
    outline: 'bg-transparent border border-slate-200',
    ghost: 'bg-transparent hover:bg-slate-50'
  }[variant];
  const s = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2', lg: 'px-6 py-3 text-lg' }[size];
  return <button ref={ref} className={twMerge('inline-flex items-center justify-center rounded-lg transition disabled:opacity-60', v, s, className)} {...props} />;
});
