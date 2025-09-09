import React from 'react';
import { twMerge } from 'tailwind-merge';
export function Card(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={twMerge('card', props.className)} />;
}
