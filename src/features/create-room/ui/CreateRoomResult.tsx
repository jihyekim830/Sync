'use client';

import { Check, CheckCircle2, Copy, LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/shared/ui/Button';

interface CreateRoomResultProps {
  roomId: string;
  inviteCode: string;
  onLoadingChange?: (isLoading: boolean) => void;
}

const COPY_FEEDBACK_DURATION = 2000;

export default function CreateRoomResult({
  roomId,
  inviteCode,
  onLoadingChange,
}: CreateRoomResultProps) {
  const router = useRouter();
  const [isCopied, setIsCopied] = useState(false);
  const [isEntering, setIsEntering] = useState(false);
  const copyFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleEnterRoom = () => {
    setIsEntering(true);
    onLoadingChange?.(true);
    router.push(`/rooms/${roomId}`);
  };

  const handleCopyInviteCode = async () => {
    await navigator.clipboard.writeText(inviteCode);
    setIsCopied(true);

    if (copyFeedbackTimerRef.current) return;

    copyFeedbackTimerRef.current = setTimeout(() => {
      setIsCopied(false);
      copyFeedbackTimerRef.current = null;
    }, COPY_FEEDBACK_DURATION);
  };

  useEffect(() => {
    return () => {
      if (copyFeedbackTimerRef.current) {
        clearTimeout(copyFeedbackTimerRef.current);
      }
    };
  }, []);

  return (
    <div aria-label="채팅방 생성 결과" className="grid gap-5">
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-3 rounded-md border bg-muted p-4 flex-col"
      >
        <span
          aria-label="채팅방 생성 완료"
          className="inline-flex shrink-0 items-center justify-center text-primary"
        >
          <CheckCircle2 className="size-9" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1 flex flex-col items-center ">
          <p className="font-medium text-foreground">채팅방이 생성되었습니다.</p>
          <p className="text-xs leading-6 text-muted-foreground">
            초대 코드를 공유하거나 바로 채팅방으로 입장할 수 있습니다.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2 items-stretch">
        <p className="text-sm font-medium text-foreground">초대 코드</p>
        <div className="flex gap-1">
          <div className="flex min-h-10 items-center w-full rounded-md border bg-background px-3 font-mono text-sm text-foreground">
            {inviteCode}
          </div>
          <Button
            type="button"
            variant="outline"
            className=""
            aria-label={isCopied ? '초대 코드 복사 완료' : '초대 코드 복사하기'}
            onClick={handleCopyInviteCode}
          >
            {isCopied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            복사
          </Button>
        </div>
      </div>
      <Button type="button" className="w-full" disabled={isEntering} onClick={handleEnterRoom}>
        <LogIn className="size-4" aria-hidden="true" />
        {isEntering ? '입장 중' : '채팅방 입장'}
      </Button>
    </div>
  );
}
