'use client';

import { LogIn } from 'lucide-react';
import { useState } from 'react';

import EnterRoomForm from '@/features/enter-room/ui/EnterRoomForm';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';

export default function EnterRoomModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isLoading) return;
    setIsOpen(nextOpen);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="mt-8 w-full"
        onClick={() => setIsOpen(true)}
      >
        <LogIn className="size-5" aria-hidden="true" />
        채팅방 입장
      </Button>

      <Modal
        open={isOpen}
        onOpenChange={handleOpenChange}
        title="채팅방 입장"
        ariaLabel="초대 코드로 채팅방에 입장하는 창입니다."
        showCloseButton
        size="sm"
      >
        <EnterRoomForm onLoadingChange={setIsLoading} />
      </Modal>
    </>
  );
}
