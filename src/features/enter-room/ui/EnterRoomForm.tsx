'use client';

import { LogIn } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';

import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

const EMPTY_INVITE_CODE_MESSAGE = '초대 코드를 입력해 주세요.';

export default function EnterRoomForm() {
  const [inviteCode, setInviteCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const hasError = Boolean(errorMessage);

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();

    if (!inviteCode.trim()) {
      setErrorMessage(EMPTY_INVITE_CODE_MESSAGE);
      return;
    }

    setErrorMessage('');
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <label htmlFor="invite-code" className="text-sm font-medium text-foreground">
        초대 코드
      </label>
      <Input
        id="invite-code"
        name="inviteCode"
        value={inviteCode}
        onChange={(event) => setInviteCode(event.target.value)}
        variant={hasError ? 'error' : 'default'}
        message={errorMessage}
        placeholder="초대 코드를 입력하세요"
        autoComplete="off"
      />
      <Button type="submit" className="w-full sm:w-auto">
        <LogIn className="size-4" aria-hidden="true" />
        채팅방 입장
      </Button>
    </form>
  );
}
