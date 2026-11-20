import { cva, type VariantProps } from 'class-variance-authority';
import { Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, useId, useState } from 'react';

import { cn } from '@/shared/lib/utils';
import { inputVariants } from '@/shared/ui/Input';

const toggleButtonVariants = cva(
  'absolute inset-y-0 right-0 flex items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      size: {
        sm: 'px-3 [&_svg]:size-4',
        md: 'px-3 [&_svg]:size-4',
        lg: 'px-4 [&_svg]:size-5',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  },
);

type PasswordInputProps = Omit<ComponentProps<'input'>, 'size' | 'type'> &
  Omit<VariantProps<typeof inputVariants>, 'hasSuffix'> & {
    message?: string;
  };

function PasswordInput({
  className,
  disabled,
  variant,
  size,
  message,
  id,
  'aria-describedby': ariaDescribedBy,
  ref,
  ...props
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);
  const isDisabled = disabled || variant === 'disabled';
  const isError = variant === 'error';
  const reactId = useId();
  const messageId = `${id || reactId}-message`;
  const describedBy = [ariaDescribedBy, message ? messageId : undefined].filter(Boolean).join(' ');

  return (
    <div data-slot="password-input-wrapper" className="grid w-full gap-1.5">
      <div className="relative">
        <input
          id={id}
          type={isVisible ? 'text' : 'password'}
          data-slot="password-input"
          data-variant={variant || 'default'}
          data-size={size || 'md'}
          className={cn(inputVariants({ variant, size, hasSuffix: true, className }))}
          disabled={isDisabled}
          aria-disabled={isDisabled || undefined}
          aria-invalid={isError || undefined}
          aria-describedby={describedBy || undefined}
          ref={ref}
          {...props}
        />
        <button
          type="button"
          data-slot="password-toggle"
          className={cn(toggleButtonVariants({ size }))}
          disabled={isDisabled}
          aria-label={isVisible ? '비밀번호 숨기기' : '비밀번호 보기'}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((prev) => !prev)}
        >
          {isVisible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
      {message ? (
        <p
          id={messageId}
          data-slot="password-input-message"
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

export { PasswordInput };
