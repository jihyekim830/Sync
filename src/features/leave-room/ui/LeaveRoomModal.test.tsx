import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { MOCK_ROOM_ID } from '@/entities/room/model/mock';
import useLeaveRoom from '@/features/leave-room/api/useLeaveRoom';
import LeaveRoomModal from '@/features/leave-room/ui/LeaveRoomModal';

vi.mock('@/features/leave-room/api/useLeaveRoom', () => ({
  default: vi.fn(),
}));

describe('LeaveRoomModal', () => {
  const mockLeaveRoom = vi.fn();
  const mockOnOpenChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLeaveRoom).mockReturnValue({
      leaveRoom: mockLeaveRoom,
      isPending: false,
    });
  });

  it('퇴장하기 버튼을 클릭하면 채팅방 퇴장 함수를 호출해야 한다', () => {
    render(<LeaveRoomModal roomId={MOCK_ROOM_ID} open onOpenChange={mockOnOpenChange} />);

    fireEvent.click(screen.getByRole('button', { name: '퇴장하기' }));

    expect(mockLeaveRoom).toHaveBeenCalledTimes(1);
  });

  it('취소 버튼을 클릭하면 모달을 닫아야 한다', () => {
    render(<LeaveRoomModal roomId={MOCK_ROOM_ID} open onOpenChange={mockOnOpenChange} />);

    fireEvent.click(screen.getByRole('button', { name: '취소' }));

    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it('채팅방 퇴장 진행 중에는 버튼이 비활성화되고 모달이 닫히지 않아야 한다', () => {
    vi.mocked(useLeaveRoom).mockReturnValue({
      leaveRoom: mockLeaveRoom,
      isPending: true,
    });

    render(<LeaveRoomModal roomId={MOCK_ROOM_ID} open onOpenChange={mockOnOpenChange} />);

    expect(screen.getByRole('button', { name: '취소' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '퇴장하기' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(mockOnOpenChange).not.toHaveBeenCalled();
  });
});
