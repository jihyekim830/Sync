'use client';

import { LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect } from 'react';

import enterRoomAction from '@/features/enter-room/api/enterRoomAction';
import { createInitialActionState } from '@/shared/model/response';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

export default function EnterRoomForm() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    enterRoomAction,
    createInitialActionState(),
  );
  const isError = state.status === 'error';

  useEffect(() => {
    if (state.status === 'success' && state.data) {
      router.push(`/room/${state.data.id}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status, state.data]);

  return (
    <form action={formAction} className="grid gap-3">
      <label htmlFor="invite-code" className="text-sm font-medium text-foreground">
        초대 코드
      </label>
      <Input
        id="invite-code"
        name="inviteCode"
        variant={isError ? 'error' : 'default'}
        message={state.message}
        placeholder="초대 코드를 입력하세요"
        autoComplete="off"
        disabled={isPending}
      />
      <Button type="submit" className="w-full sm:w-auto" disabled={isPending}>
        <LogIn className="size-4" aria-hidden="true" />
        {isPending ? '입장 중' : '채팅방 입장'}
      </Button>
    </form>
  );
}
