'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { UploadCloudIcon } from 'lucide-react';
import { type ComponentProps, type DragEvent, useId, useState } from 'react';

import { cn, formatFileSize } from '@/shared/lib/utils';
import { Card } from '@/shared/ui/Card';

const fileUploaderVariants = cva(
  'relative flex cursor-pointer flex-col justify-center overflow-hidden rounded-lg border border-dashed bg-card text-card-foreground shadow-none ring-0 transition-[border-color,background-color,box-shadow] ' +
    'hover:border-primary/70 hover:bg-accent/60 focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/30 ' +
    'data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/10 data-[dragging=true]:ring-3 data-[dragging=true]:ring-primary/25 ' +
    'data-[disabled=true]:pointer-events-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:bg-muted/60 data-[disabled=true]:text-muted-foreground data-[disabled=true]:opacity-60 ' +
    'data-[invalid=true]:border-destructive data-[invalid=true]:ring-3 data-[invalid=true]:ring-destructive/20',
  {
    variants: {
      variant: {
        default: '',
        disabled: '',
        error: '',
      },
      size: {
        sm: 'min-h-28 gap-2 px-4 py-4 text-sm',
        md: 'min-h-36 gap-3 px-5 py-5 text-sm',
        lg: 'min-h-44 gap-4 px-6 py-6 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  },
);

const iconVariants = cva(
  'flex shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground',
  {
    variants: {
      size: {
        sm: 'size-8 [&_svg]:size-4',
        md: 'size-10 [&_svg]:size-5',
        lg: 'size-12 [&_svg]:size-6',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  },
);

type FileUploaderProps = Omit<ComponentProps<'input'>, 'size' | 'type'> &
  VariantProps<typeof fileUploaderVariants> & {
    description?: string;
    label?: string;
    maxSize?: number; // 단위: bytes
    message?: string;
  };

function FileUploader({
  className,
  disabled,
  variant,
  size,
  description = '클릭하거나 파일을 여기에 드래그하세요.',
  maxSize,
  message,
  id,
  'aria-describedby': ariaDescribedBy,
  ref,
  ...props
}: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const isDisabled = disabled || variant === 'disabled';
  const isError = variant === 'error';
  const reactId = useId();
  const baseId = id || reactId;
  const messageId = `${baseId}-message`;
  const maxSizeId = `${baseId}-max-size`;
  const describedBy = [
    ariaDescribedBy,
    message ? messageId : undefined,
    maxSize ? maxSizeId : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (isDisabled) return;

    setIsDragging(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (isDisabled) return;

    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (isDisabled) return;

    setIsDragging(false);
    const input = event.currentTarget.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement | null;
    const files = event.dataTransfer.files;

    if (!input || !files || files.length === 0) return;

    const dataTransfer = new DataTransfer();
    Array.from(files).forEach((file) => dataTransfer.items.add(file));
    input.files = dataTransfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  return (
    <div data-slot="file-uploader-wrapper" className="grid w-full gap-1.5">
      <Card
        asChild
        data-testid="file-uploader-dropzone"
        data-slot="file-uploader"
        data-variant={variant || 'default'}
        data-size={size || 'md'}
        data-dragging={isDragging ? 'true' : 'false'}
        data-disabled={isDisabled ? 'true' : 'false'}
        data-invalid={isError ? 'true' : 'false'}
        className={cn(fileUploaderVariants({ variant, size, className }))}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <label>
          <input
            id={baseId}
            type="file"
            data-slot="file-uploader-input"
            className="sr-only"
            disabled={isDisabled}
            aria-disabled={isDisabled || undefined}
            aria-invalid={isError || undefined}
            aria-describedby={describedBy || undefined}
            ref={ref}
            {...props}
          />
          <span className="flex justify-center items-center flex-col gap-3 min-w-0">
            <span className={cn(iconVariants({ size }))} aria-hidden="true">
              <UploadCloudIcon />
            </span>
            <span
              data-slot="file-uploader-description"
              className="text-muted-foreground min-w-0 select-none"
            >
              {description}
            </span>
            {maxSize && (
              <span
                id={maxSizeId}
                data-slot="file-uploader-max-size"
                className="self-end text-xs text-muted-foreground select-none"
              >
                최대 {formatFileSize(maxSize)}
              </span>
            )}
          </span>
        </label>
      </Card>
      {message && (
        <p
          id={messageId}
          data-slot="file-uploader-message"
          aria-live={isError ? 'polite' : 'off'}
          className={cn('text-sm selection:bg-primary/80', {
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

export { FileUploader, fileUploaderVariants };
