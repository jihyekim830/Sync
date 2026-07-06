'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { UserRound } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

import { cn } from '@/shared/lib/utils';

const avatarVariants = cva('relative shrink-0 overflow-hidden rounded-full', {
  variants: {
    size: {
      sm: 'size-6',
      md: 'size-9',
      lg: 'size-12',
      xl: 'size-16',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

type AvatarProps = React.ComponentPropsWithoutRef<'div'> & {
  src?: string | null;
  alt: string;
  fallbackClassName?: string;
  iconClassName?: string;
} & VariantProps<typeof avatarVariants>;

export function Avatar({
  src,
  alt,
  className,
  fallbackClassName,
  iconClassName,
  size,
  ...props
}: AvatarProps) {
  const [hasError, setHasError] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);

  if (src !== prevSrc) {
    setPrevSrc(src);
    setHasError(false);
  }

  const isDecorative = alt === '';

  return (
    <div className={cn(avatarVariants({ size }), className)} {...props}>
      {hasError || !src ? (
        <div
          role={isDecorative ? undefined : 'img'}
          aria-label={isDecorative ? undefined : alt}
          aria-hidden={isDecorative ? true : undefined}
          className={cn(
            'flex size-full items-center justify-center bg-primary text-primary-foreground',
            fallbackClassName,
          )}
        >
          <UserRound className={cn('size-3/5', iconClassName)} aria-hidden="true" />
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          // 이미지 업로드 시점에 최적화를 진행하므로 Next.js의 자체 이미지 최적화 옵션을 비활성화했습니다.
          unoptimized
          onError={() => setHasError(true)}
          className="object-cover"
        />
      )}
    </div>
  );
}
