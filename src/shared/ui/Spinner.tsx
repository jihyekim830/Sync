import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2Icon } from 'lucide-react';
import { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

const spinnerVariants = cva('shrink-0 animate-spin text-primary', {
  variants: {
    size: {
      sm: 'size-4',
      md: 'size-5',
      lg: 'size-6',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

type SpinnerProps = Omit<ComponentProps<typeof Loader2Icon>, 'size'> &
  VariantProps<typeof spinnerVariants>;

function Spinner({ className, size, 'aria-label': ariaLabel = 'Loading', ...props }: SpinnerProps) {
  return (
    <Loader2Icon
      role="status"
      aria-label={ariaLabel}
      data-slot="spinner"
      data-size={size || 'md'}
      className={cn(spinnerVariants({ size, className }))}
      {...props}
    />
  );
}

export { Spinner, spinnerVariants };
