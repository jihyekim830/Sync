import { MessageSquarePlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect } from 'react';

import { type RoomInsertResult } from '@/entities/room/model/schema';
import createRoomAction from '@/features/create-room/api/createRoomAction';
import CreateRoomResult from '@/features/create-room/ui/CreateRoomResult';
import { executeAction } from '@/shared/lib/action';
import { type ActionState, createInitialActionState } from '@/shared/model/action';
import { AUTH_REDIRECT_REASON } from '@/shared/model/auth';
import { ERROR_CODES } from '@/shared/model/error';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

interface CreateRoomFormProps {
  onLoadingChange?: (isLoading: boolean) => void;
}

function CreateRoomForm({ onLoadingChange }: CreateRoomFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    (prevState: ActionState<RoomInsertResult>, formData: FormData) =>
      executeAction(() => createRoomAction(prevState, formData)),
    createInitialActionState<RoomInsertResult>(),
  );
  const isError = state.status === 'error';

  useEffect(() => {
    onLoadingChange?.(isPending);
  }, [isPending, onLoadingChange]);

  useEffect(() => {
    if (state.status === 'error' && state.error.code === ERROR_CODES.AUTH.UNAUTHORIZED) {
      router.replace(`/login?reason=${AUTH_REDIRECT_REASON.SESSION_EXPIRED}`);
    }
  }, [state.status, state.error, router]);

  if (state.status === 'success' && state.data) {
    return (
      <CreateRoomResult
        roomId={state.data.id}
        inviteCode={state.data.inviteCode}
        onLoadingChange={onLoadingChange}
      />
    );
  }

  return (
    <form action={formAction} className="grid gap-3">
      <label htmlFor="room-name" className="text-sm font-medium text-foreground">
        채팅방 이름
      </label>
      <Input
        id="room-name"
        name="roomName"
        variant={isError ? 'error' : 'default'}
        message={state.error?.message}
        placeholder="채팅방 이름을 입력하세요"
        autoComplete="off"
        disabled={isPending}
      />
      <Button type="submit" className="w-full sm:w-auto" disabled={isPending}>
        <MessageSquarePlus className="size-4" aria-hidden="true" />
        {isPending ? '생성 중' : '채팅방 생성'}
      </Button>
    </form>
  );
}

export default CreateRoomForm;
