'use client';

import { MessageSquarePlus } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useState } from 'react';

import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { Modal } from '@/shared/ui/Modal';

const ROOM_NAME_ERROR_MESSAGE = '채팅방 이름을 입력해 주세요.';

function CreateRoomModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleOpenChange = (isOpen: boolean) => {
    setIsOpen(isOpen);
    if (!isOpen) {
      setRoomName('');
      setErrorMessage('');
    }
  };

  const handleRoomNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setRoomName(event.target.value);
    if (errorMessage) {
      setErrorMessage('');
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!roomName.trim()) {
      setErrorMessage(ROOM_NAME_ERROR_MESSAGE);
      return;
    }

    setErrorMessage('');
  };

  return (
    <>
      <Button type="button" size="lg" className="mt-8 w-full" onClick={() => setIsOpen(true)}>
        <MessageSquarePlus className="size-5" aria-hidden="true" />
        채팅방 생성
      </Button>

      <Modal
        open={isOpen}
        onOpenChange={handleOpenChange}
        title="채팅방 생성"
        ariaLabel="새 채팅방을 생성하는 창입니다."
        showCloseButton
        size="sm"
        footer={
          <Button form="create-room-form" type="submit" className="w-full sm:w-auto">
            <MessageSquarePlus className="size-4" aria-hidden="true" />
            채팅방 생성
          </Button>
        }
      >
        <form id="create-room-form" className="grid gap-3" onSubmit={handleSubmit}>
          <label htmlFor="room-name" className="text-sm font-medium text-foreground">
            채팅방 이름
          </label>
          <Input
            id="room-name"
            value={roomName}
            onChange={handleRoomNameChange}
            variant={errorMessage ? 'error' : 'default'}
            message={errorMessage}
            placeholder="채팅방 이름을 입력하세요"
            autoComplete="off"
          />
        </form>
      </Modal>
    </>
  );
}

export { CreateRoomModal };
