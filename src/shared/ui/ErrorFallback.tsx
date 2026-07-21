'use client';

import { FallbackProps } from 'react-error-boundary';

import { Button } from '@/shared/ui/Button';

interface ErrorFallbackProps extends FallbackProps {
  title?: string;
  defaultMessage?: string;
}

export default function ErrorFallback({
  error,
  resetErrorBoundary,
  title = '일시적인 오류가 발생했습니다.',
  defaultMessage = '요청을 처리하는 중에 예기치 못한 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.',
}: ErrorFallbackProps) {
  const errorMessage = error instanceof Error ? error.message : defaultMessage;

  return (
    <div className="relative flex flex-1 min-h-0 overflow-hidden items-center justify-center">
      <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm font-medium text-destructive">{title}</p>
        <p className="text-xs text-muted-foreground max-w-md break-all">{errorMessage}</p>
        <Button onClick={resetErrorBoundary} variant="outline" size="sm" className="mt-2">
          다시 시도
        </Button>
      </div>
    </div>
  );
}
