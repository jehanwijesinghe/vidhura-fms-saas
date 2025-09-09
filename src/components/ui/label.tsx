import React from 'react';
import { twMerge } from 'tailwind-merge';
export function Label(props: React.HTMLAttributes<HTMLLabelElement>) {
  return <label {...props} className={twMerge('text-sm font-medium text-slate-700', props.className)} />;
}
