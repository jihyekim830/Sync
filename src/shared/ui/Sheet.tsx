'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { XIcon } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import { type ComponentProps, type ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';

const sheetContentVariants = cva(
  'fixed z-50 flex max-h-screen max-w-screen flex-col bg-card text-card-foreground shadow-lg ring-1 ring-foreground/5 duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 dark:ring-foreground/10',
  {
    variants: {
      side: {
        top: '[top:0] [left:0] [right:0] w-full border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
        right:
          '[top:0] [right:0] [bottom:0] h-full border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right',
        bottom:
          '[bottom:0] [left:0] [right:0] w-full border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
        left: '[top:0] [bottom:0] [left:0] h-full border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left',
      },
      size: {
        sm: '',
        md: '',
        lg: '',
      },
    },
    compoundVariants: [
      {
        side: ['left', 'right'],
        size: 'sm',
        className: 'w-[85vw] lg:w-[35vw]',
      },
      {
        side: ['left', 'right'],
        size: 'md',
        className: 'w-[90vw] lg:w-[50vw]',
      },
      {
        side: ['left', 'right'],
        size: 'lg',
        className: 'w-[95vw] lg:w-[70vw]',
      },
      {
        side: ['top', 'bottom'],
        size: 'sm',
        className: 'h-[40vh]',
      },
      {
        side: ['top', 'bottom'],
        size: 'md',
        className: 'h-[55vh]',
      },
      {
        side: ['top', 'bottom'],
        size: 'lg',
        className: 'h-[70vh]',
      },
    ],
    defaultVariants: {
      side: 'right',
      size: 'md',
    },
  },
);

function SheetRoot({ ...props }: ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetClose({ ...props }: ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({ ...props }: ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({ className, ...props }: ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-background/80 backdrop-blur-sm data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        className,
      )}
      {...props}
    />
  );
}

function SheetContent({
  className,
  children,
  side,
  size,
  ...props
}: ComponentProps<typeof SheetPrimitive.Content> & VariantProps<typeof sheetContentVariants>) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side || 'right'}
        data-size={size || 'md'}
        className={cn(sheetContentVariants({ side, size }), className)}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-header"
      className={cn(
        'grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-6 pt-6',
        className,
      )}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        'mt-auto flex flex-col-reverse gap-2 border-t px-6 py-4 sm:flex-row sm:justify-end',
        className,
      )}
      {...props}
    />
  );
}

function SheetTitle({ className, ...props }: ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn('min-w-0 font-heading text-base font-medium', className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

type SheetProps = ComponentProps<typeof SheetRoot> &
  VariantProps<typeof sheetContentVariants> & {
    title: string;
    srDescription?: string;
    footer?: ReactNode;
    /**
     * 닫기 버튼을 숨기면 사용자가 Sheet에서 빠져나갈 명시적인 조작 수단을 잃을 수 있습니다.
     * 반드시 footer나 본문에 별도의 닫기 동작이 있을 때만 사용하세요.
     */
    dangerouslyHideCloseButton?: boolean;
    contentClassName?: string;
    children: ReactNode;
  };

function Sheet({
  title,
  srDescription,
  footer,
  dangerouslyHideCloseButton = false,
  side,
  size,
  contentClassName,
  children,
  ...props
}: SheetProps) {
  const fallbackSrDescription = srDescription || `${title} 작업을 진행하는 패널입니다.`;

  return (
    <SheetRoot {...props}>
      <SheetContent side={side} size={size} className={cn('gap-0 p-0', contentClassName)}>
        <SheetHeader>
          <SheetTitle className="pr-1">{title}</SheetTitle>
          {!dangerouslyHideCloseButton && (
            <SheetClose
              aria-label="시트 닫기"
              className="-mt-1 -mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none disabled:pointer-events-none"
            >
              <XIcon aria-hidden="true" className="size-4" />
            </SheetClose>
          )}
          <SheetDescription className="sr-only">{fallbackSrDescription}</SheetDescription>
        </SheetHeader>
        <div data-slot="sheet-body" className="min-h-0 flex-1 overflow-y-auto px-6 py-5 text-sm">
          {children}
        </div>
        {footer && <SheetFooter>{footer}</SheetFooter>}
      </SheetContent>
    </SheetRoot>
  );
}

export { Sheet, sheetContentVariants };
