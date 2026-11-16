import { useEffect, useRef, useState } from 'react';

const DEFAULT_TIMEOUT = 2000;

interface UseClipboardParams {
  timeout?: number;
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export default function useClipboard({
  timeout = DEFAULT_TIMEOUT,
  onSuccess,
  onError,
}: UseClipboardParams = {}) {
  const [isCopied, setIsCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const copy = async (text: string) => {
    if (!text || isCopied) {
      return;
    }

    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        throw new Error('클립보드 복사를 지원하지 않는 환경입니다.');
      }

      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      onSuccess?.();

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        setIsCopied(false);
        timerRef.current = null;
      }, timeout);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('클립보드 복사에 실패했습니다.'));
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { isCopied, copy };
}
