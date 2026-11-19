import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import useDeleteAccount from '@/features/delete-account/api/useDeleteAccount';
import DeleteAccountModal from '@/features/delete-account/ui/DeleteAccountModal';

vi.mock('@/features/delete-account/api/useDeleteAccount', () => ({
  default: vi.fn(),
}));

describe('DeleteAccountModal', () => {
  const mockDeleteAccount = vi.fn();
  const mockOnOpenChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDeleteAccount).mockReturnValue({
      deleteAccount: mockDeleteAccount,
      isPending: false,
    });
  });

  it('탈퇴하기 버튼을 클릭하면 deleteAccount 함수를 호출해야 한다', () => {
    render(<DeleteAccountModal open onOpenChange={mockOnOpenChange} />);

    fireEvent.click(screen.getByRole('button', { name: '탈퇴하기' }));

    expect(mockDeleteAccount).toHaveBeenCalledTimes(1);
  });

  it('취소 버튼을 클릭하면 모달 닫힘 핸들러를 호출해야 한다', () => {
    render(<DeleteAccountModal open onOpenChange={mockOnOpenChange} />);

    fireEvent.click(screen.getByRole('button', { name: '취소' }));

    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it('회원탈퇴 진행 중에는 버튼이 비활성화되고 모달이 닫히지 않아야 한다', () => {
    vi.mocked(useDeleteAccount).mockReturnValue({
      deleteAccount: mockDeleteAccount,
      isPending: true,
    });

    render(<DeleteAccountModal open onOpenChange={mockOnOpenChange} />);

    expect(screen.getByRole('button', { name: '취소' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '탈퇴하기' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: '모달 닫기' }));
    expect(mockOnOpenChange).not.toHaveBeenCalled();
  });
});
