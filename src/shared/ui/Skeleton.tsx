import { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

export default function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('animate-pulse rounded-2xl bg-muted', className)}
      {...props}
    />
  );
}
