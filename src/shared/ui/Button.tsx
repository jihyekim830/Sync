'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import * as React from 'react';

import { cn } from '@/shared/lib/utils';

const buttonVariants = cva(
  'group/button inline-flex shrink-0 items-center justify-center rounded-md text-sm font-medium whitespace-nowrap select-none transition-all outline-none ' +
    'focus-visible:ring-3 focus-visible:ring-ring/30 ' +
    'active:brightness-95 ' +
    'disabled:pointer-events-none disabled:opacity-50 disabled:bg-muted disabled:text-muted-foreground',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary/80',
        secondary:
          'bg-secondary brightness-90 text-secondary-foreground hover:brightness-100 aria-expanded:brightness-100',
        ghost: 'hover:bg-muted hover:text-foreground aria-expanded:bg-muted',
        outline:
          'border border-primary bg-background hover:bg-primary/10 active:bg-primary/20 hover:text-foreground aria-expanded:bg-primary/10',
        destructive: 'bg-destructive/90 text-white/90 hover:bg-destructive/80 active:brightness-90',
        disabled: '',
      },
      size: {
        sm: 'h-8 gap-1 px-3 text-sm',
        md: 'h-9 gap-1.5 px-4 text-sm',
        lg: 'h-10 gap-2 px-5 text-base',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

function Button({
  className,
  asChild = false,
  variant,
  size,
  disabled,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';
  const isDisabled = disabled || variant === 'disabled';

  return (
    <Comp
      data-slot="button"
      data-variant={variant || 'primary'}
      data-size={size || 'md'}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={isDisabled}
      aria-disabled={isDisabled || undefined}
      {...props}
    />
  );
}

export { Button, buttonVariants };
