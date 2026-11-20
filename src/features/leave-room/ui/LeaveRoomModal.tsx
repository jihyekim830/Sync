'use client';

import useLeaveRoom from '@/features/leave-room/api/useLeaveRoom';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';

interface LeaveRoomModalProps {
  roomId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function LeaveRoomModal({ roomId, open, onOpenChange }: LeaveRoomModalProps) {
  const { leaveRoom, isPending } = useLeaveRoom(roomId);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) return;
    onOpenChange(nextOpen);
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="채팅방 퇴장"
      ariaLabel="채팅방 퇴장 의사를 확인하는 창입니다."
      showCloseButton
      size="sm"
      footer={
        <div className="flex w-full justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenChange(false)}
            disabled={isPending}
          >
            취소
          </Button>
          <Button type="button" variant="destructive" onClick={leaveRoom} disabled={isPending}>
            퇴장하기
          </Button>
        </div>
      }
    >
      <div className="space-y-2">
        <p className="font-medium text-foreground">정말 퇴장하시겠어요?</p>
        <p className="text-muted-foreground">재입장하더라도 기존 메시지는 다시 볼 수 없습니다.</p>
      </div>
    </Modal>
  );
}
