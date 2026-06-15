import { MessageSquarePlus } from 'lucide-react';
import { useActionState } from 'react';

import createRoomAction from '@/features/create-room/api/createRoomAction';
import { createInitialActionState } from '@/shared/model/response';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

function CreateRoomForm() {
  const [state, formAction, isPending] = useActionState(
    createRoomAction,
    createInitialActionState(),
  );
  const isError = state.status === 'error';

  return (
    <form action={formAction} className="grid gap-3">
      <label htmlFor="room-name" className="text-sm font-medium text-foreground">
        채팅방 이름
      </label>
      <Input
        id="room-name"
        name="roomName"
        variant={isError ? 'error' : 'default'}
        message={state.message}
        placeholder="채팅방 이름을 입력하세요"
        autoComplete="off"
        disabled={isPending}
      />
      <Button type="submit" className="w-full sm:w-auto" disabled={isPending}>
        <MessageSquarePlus className="size-4" aria-hidden="true" />
        {isPending ? '생성 중' : '채팅방 생성'}
      </Button>

      {state.status === 'success' && state.data ? (
        <div
          role="status"
          className="mt-4 rounded-md border bg-muted px-4 py-3 text-sm text-foreground"
        >
          <p className="font-medium">{state.message}</p>
          <p className="mt-1 text-muted-foreground">초대 코드: {state.data.inviteCode}</p>
        </div>
      ) : null}
    </form>
  );
}

export default CreateRoomForm;
