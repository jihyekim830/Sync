import { cva, type VariantProps } from 'class-variance-authority';
import { useId } from 'react';

import { cn } from '@/shared/lib/utils';

const inputVariants = cva(
  'w-full min-w-0 rounded-3xl border border-transparent bg-input/50 py-1 text-base transition-[color,box-shadow,background-color] outline-none ' +
    'selection:bg-primary/80 ' +
    'file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground ' +
    'placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/30 ' +
    'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 ' +
    'aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm ' +
    'dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 ' +
    '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
  {
    variants: {
      variant: {
        default: '',
        error: 'text-destructive',
        disabled: '',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-9 px-3 text-sm',
        lg: 'h-10 px-4 text-base',
      },
      hasSuffix: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      {
        size: 'sm',
        hasSuffix: true,
        className: 'pr-9',
      },
      {
        size: 'md',
        hasSuffix: true,
        className: 'pr-10',
      },
      {
        size: 'lg',
        hasSuffix: true,
        className: 'pr-11',
      },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'md',
      hasSuffix: false,
    },
  },
);

const suffixVariants = cva(
  'pointer-events-none absolute inset-y-0 right-0 flex items-center text-muted-foreground',
  {
    variants: {
      size: {
        sm: 'px-3 text-sm [&_svg]:size-4',
        md: 'px-3 text-sm [&_svg]:size-4',
        lg: 'px-4 text-base [&_svg]:size-5',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  },
);

type InputType = 'text' | 'password' | 'number' | 'email' | 'tel';

type InputProps = Omit<React.ComponentProps<'input'>, 'size' | 'type'> &
  VariantProps<typeof inputVariants> & {
    type?: InputType;
    message?: string;
    suffix?: React.ReactNode;
  };

function Input({
  className,
  disabled,
  variant,
  size,
  type = 'text',
  message,
  suffix,
  id,
  'aria-describedby': ariaDescribedBy,
  ref,
  ...props
}: InputProps) {
  const isDisabled = disabled || variant === 'disabled';
  const isError = variant === 'error';
  const reactId = useId();
  const messageId = `${id || reactId}-message`;
  const describedBy = [ariaDescribedBy, message ? messageId : undefined].filter(Boolean).join(' ');

  return (
    <div data-slot="input-wrapper" className="grid w-full gap-1.5">
      <div className="relative">
        <input
          id={id}
          type={type}
          data-slot="input"
          data-variant={variant || 'default'}
          data-size={size || 'md'}
          className={cn(inputVariants({ variant, size, hasSuffix: Boolean(suffix), className }))}
          disabled={isDisabled}
          aria-disabled={isDisabled || undefined}
          aria-invalid={isError || undefined}
          aria-describedby={describedBy || undefined}
          ref={ref}
          {...props}
        />
        {suffix ? (
          <span data-slot="input-suffix" className={cn(suffixVariants({ size }))}>
            {suffix}
          </span>
        ) : null}
      </div>
      {message ? (
        <p
          id={messageId}
          data-slot="input-message"
          aria-live={isError ? 'polite' : 'off'}
          className={cn('text-sm', {
            'text-destructive': isError,
            'text-muted-foreground': !isError,
          })}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}

export { Input, inputVariants };
