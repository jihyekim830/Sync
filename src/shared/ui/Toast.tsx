'use client';

import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleXIcon,
  InfoIcon,
  LoaderCircleIcon,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import {
  type ExternalToast,
  toast as sonnerToast,
  Toaster as Sonner,
  type ToasterProps,
} from 'sonner';

import { cn } from '@/shared/lib/utils';

type ToastMessage = ReactNode | (() => ReactNode);
type ToastPromiseData<TData> = Parameters<typeof sonnerToast.promise<TData>>[1];

const toastClassName =
  'group toast group-[.toaster]:bg-card group-[.toaster]:text-card-foreground ' +
  'group-[.toaster]:border-border group-[.toaster]:shadow-lg group-[.toaster]:ring-1 ' +
  'group-[.toaster]:ring-foreground/5 group-[.toaster]:rounded-xl';

const toastIconClassName = 'size-4 rounded-full stroke-[2.25]';

const toast = {
  default(message: ToastMessage, options?: ExternalToast) {
    return sonnerToast.message(message, options);
  },
  success(message: ToastMessage, options?: ExternalToast) {
    return sonnerToast.success(message, options);
  },
  error(message: ToastMessage, options?: ExternalToast) {
    return sonnerToast.error(message, options);
  },
  warning(message: ToastMessage, options?: ExternalToast) {
    return sonnerToast.warning(message, options);
  },
  info(message: ToastMessage, options?: ExternalToast) {
    return sonnerToast.info(message, options);
  },
  promise<TData>(
    promise: Promise<TData> | (() => Promise<TData>),
    options?: ToastPromiseData<TData>,
  ) {
    return sonnerToast.promise(promise, options);
  },
};

function Toast({ className, toastOptions, ...props }: ToasterProps) {
  return (
    <Sonner
      theme="system"
      position="top-right"
      className={cn('toaster group', className)}
      icons={{
        success: <CircleCheckIcon className={cn(toastIconClassName, 'text-green-600')} />,
        error: <CircleXIcon className={cn(toastIconClassName, 'text-red-600')} />,
        warning: <CircleAlertIcon className={cn(toastIconClassName, 'text-amber-600')} />,
        info: <InfoIcon className={cn(toastIconClassName, 'text-blue-600')} />,
        loading: (
          <LoaderCircleIcon
            className={cn(toastIconClassName, 'animate-spin text-muted-foreground')}
          />
        ),
      }}
      style={
        {
          '--normal-bg': 'var(--card)',
          '--normal-text': 'var(--card-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius-xl)',
        } as CSSProperties
      }
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast: cn(toastClassName, toastOptions?.classNames?.toast),
          title: cn('!text-sm !font-medium', toastOptions?.classNames?.title),
          description: cn('!text-sm !text-muted-foreground', toastOptions?.classNames?.description),
          icon: cn('!mt-0.5', toastOptions?.classNames?.icon),
          actionButton: cn(
            '!bg-primary !text-primary-foreground !hover:bg-primary/80',
            toastOptions?.classNames?.actionButton,
          ),
        },
      }}
      {...props}
    />
  );
}

export { Toast, toast };
