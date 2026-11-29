'use client';

import { MessageSquarePlus } from 'lucide-react';
import { useState } from 'react';

import CreateRoomForm from '@/features/create-room/ui/CreateRoomForm';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';

export default function CreateRoomModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isLoading) return;
    setIsOpen(nextOpen);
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
      >
        <CreateRoomForm onLoadingChange={setIsLoading} />
      </Modal>
    </>
  );
}
