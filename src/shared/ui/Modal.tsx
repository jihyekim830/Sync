'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { XIcon } from 'lucide-react';
import { type ComponentProps, type ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/Dialog';

const modalContentVariants = cva('', {
  variants: {
    size: {
      sm: 'max-w-sm',
      md: 'max-w-lg',
      lg: 'max-w-2xl',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

type ModalProps = ComponentProps<typeof Dialog> &
  VariantProps<typeof modalContentVariants> & {
    title: string;
    ariaLabel?: string;
    footer?: ReactNode;
    showCloseButton?: boolean;
    contentClassName?: string;
    children: ReactNode;
  };

function Modal({
  title,
  ariaLabel,
  footer,
  showCloseButton = false,
  size,
  contentClassName,
  children,
  ...props
}: ModalProps) {
  const fallbackAriaLabel = ariaLabel || `${title} 작업을 진행하는 창입니다.`;

  return (
    <Dialog {...props}>
      <DialogContent
        data-size={size || 'md'}
        className={cn(modalContentVariants({ size }), 'gap-0 p-0', contentClassName)}
      >
        <DialogHeader
          className={cn(
            'grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-1.5 px-6 pt-6',
            'items-center',
          )}
        >
          <DialogTitle className="min-w-0 pr-1">{title}</DialogTitle>
          {showCloseButton && (
            <DialogClose
              aria-label="모달 닫기"
              className="row-span-2 -mt-1 -mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none disabled:pointer-events-none"
            >
              <XIcon aria-hidden="true" className="size-4" />
            </DialogClose>
          )}
          <DialogDescription className="sr-only">{fallbackAriaLabel}</DialogDescription>
        </DialogHeader>
        <div data-slot="modal-content" className="px-6 py-5 text-sm">
          {children}
        </div>
        {footer && <DialogFooter className="border-t px-6 py-4">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}

export { Modal, modalContentVariants };
