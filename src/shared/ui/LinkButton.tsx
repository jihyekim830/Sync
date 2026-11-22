'use client';

import { type VariantProps } from 'class-variance-authority';
import Link from 'next/link';
import { type ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';
import { buttonVariants } from '@/shared/ui/Button';

type LinkButtonProps = ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>;

function LinkButton({ className, variant, size, ...props }: LinkButtonProps) {
  return (
    <Link
      data-slot="link-button"
      data-variant={variant || 'primary'}
      data-size={size || 'md'}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { LinkButton };
