'use client';

import useDeleteAccount from '@/features/delete-account/api/useDeleteAccount';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';

interface DeleteAccountModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DeleteAccountModal({ open, onOpenChange }: DeleteAccountModalProps) {
  const { deleteAccount, isPending } = useDeleteAccount();

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) return;
    onOpenChange(nextOpen);
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="회원 탈퇴"
      ariaLabel="회원 탈퇴 의사를 확인하는 창입니다."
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
          <Button type="button" variant="destructive" onClick={deleteAccount} disabled={isPending}>
            탈퇴하기
          </Button>
        </div>
      }
    >
      <div className="space-y-2">
        <p className="font-medium text-foreground">정말 탈퇴하시겠어요?</p>
        <p className="text-muted-foreground">
          탈퇴 시 계정 정보와 이용 기록이 삭제되며, 삭제된 데이터는 복구할 수 없습니다.
        </p>
      </div>
    </Modal>
  );
}
