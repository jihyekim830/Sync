import { cva, type VariantProps } from 'class-variance-authority';
import { ComponentProps, useId } from 'react';

import { cn } from '@/shared/lib/utils';

const textareaVariants = cva(
  'flex field-sizing-content w-full resize-none rounded-2xl border border-transparent bg-input/50 text-base transition-[color,box-shadow,background-color] outline-none ' +
    'placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/30 ' +
    'selection:bg-primary/80 ' +
    'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm ' +
    'dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
  {
    variants: {
      variant: {
        default: '',
        disabled: '',
        readonly: 'bg-muted/60 text-muted-foreground',
        error: 'text-destructive',
      },
      size: {
        sm: 'min-h-20 px-3 py-2 text-sm',
        md: 'min-h-24 px-3 py-3 text-sm',
        lg: 'min-h-32 px-4 py-3 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  },
);

type TextareaProps = Omit<ComponentProps<'textarea'>, 'size'> &
  VariantProps<typeof textareaVariants> & {
    message?: string;
  };

function Textarea({
  className,
  disabled,
  readOnly,
  variant,
  size,
  message,
  id,
  value,
  defaultValue,
  'aria-describedby': ariaDescribedBy,
  ref,
  ...props
}: TextareaProps) {
  const isDisabled = disabled || variant === 'disabled';
  const isReadonly = readOnly || variant === 'readonly';
  const isError = variant === 'error';
  const reactId = useId();
  const baseId = id || reactId;
  const messageId = `${baseId}-message`;

  const describedBy = [ariaDescribedBy, message ? messageId : undefined].filter(Boolean).join(' ');

  return (
    <div data-slot="textarea-wrapper" className="grid w-full gap-1.5">
      <textarea
        id={baseId}
        data-slot="textarea"
        data-variant={variant || 'default'}
        data-size={size || 'md'}
        className={cn(textareaVariants({ variant, size, className }))}
        disabled={isDisabled}
        readOnly={isReadonly}
        aria-disabled={isDisabled || undefined}
        aria-readonly={isReadonly || undefined}
        aria-invalid={isError || undefined}
        aria-describedby={describedBy || undefined}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        ref={ref}
        {...props}
      />
      {message && (
        <p
          id={messageId}
          data-slot="textarea-message"
          aria-live={isError ? 'polite' : 'off'}
          className={cn('text-sm', {
            'text-destructive': isError,
            'text-muted-foreground': !isError,
          })}
        >
          {message}
        </p>
      )}
    </div>
  );
}

export { Textarea, textareaVariants };
