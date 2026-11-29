'use client';

import { LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect } from 'react';

import { type RoomEnterResult } from '@/entities/room/model/schema';
import enterRoomAction from '@/features/enter-room/api/enterRoomAction';
import { executeAction } from '@/shared/lib/action';
import { type ActionState, createInitialActionState } from '@/shared/model/action';
import { AUTH_REDIRECT_REASON } from '@/shared/model/auth';
import { ERROR_CODES } from '@/shared/model/error';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

interface EnterRoomFormProps {
  onLoadingChange?: (isLoading: boolean) => void;
}

export default function EnterRoomForm({ onLoadingChange }: EnterRoomFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    (prevState: ActionState<RoomEnterResult>, formData: FormData) =>
      executeAction(() => enterRoomAction(prevState, formData)),
    createInitialActionState<RoomEnterResult>(),
  );
  const isLoading = isPending || state.status === 'success';
  const isError = state.status === 'error';

  useEffect(() => {
    onLoadingChange?.(isLoading);
  }, [isLoading, onLoadingChange]);

  useEffect(() => {
    if (state.status === 'success' && state.data) {
      router.push(`/rooms/${state.data.id}`);
    }

    if (state.status === 'error' && state.error.code === ERROR_CODES.AUTH.UNAUTHORIZED) {
      router.replace(`/login?reason=${AUTH_REDIRECT_REASON.SESSION_EXPIRED}`);
    }
  }, [state.status, state.data, state.error, router]);

  return (
    <form action={formAction} className="grid gap-3">
      <label htmlFor="invite-code" className="text-sm font-medium text-foreground">
        초대 코드
      </label>
      <Input
        id="invite-code"
        name="inviteCode"
        variant={isError ? 'error' : 'default'}
        message={state.error?.message}
        placeholder="초대 코드를 입력하세요"
        autoComplete="off"
        disabled={isLoading}
      />
      <Button type="submit" className="w-full sm:w-auto" disabled={isLoading}>
        <LogIn className="size-4" aria-hidden="true" />
        {isLoading ? '입장 중' : '채팅방 입장'}
      </Button>
    </form>
  );
}
