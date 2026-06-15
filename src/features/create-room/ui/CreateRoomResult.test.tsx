import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

import CreateRoomResult from '@/features/create-room/ui/CreateRoomResult';

describe('CreateRoomResult', () => {
  let writeTextMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    writeTextMock = vi.fn();
    vi.clearAllMocks();

    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });
  });

  it('생성 완료 메시지와 초록 체크 아이콘, 초대 코드, 액션 버튼을 렌더링해야 한다', () => {
    render(<CreateRoomResult inviteCode="SYNC-1234" />);

    expect(screen.getByRole('status')).toHaveTextContent('채팅방이 생성되었습니다.');
    expect(screen.getByLabelText('채팅방 생성 완료')).toBeInTheDocument();
    expect(screen.getByText('SYNC-1234')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '초대 코드 복사하기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '채팅방 입장하기' })).toBeInTheDocument();
  });

  it('초대 코드 복사하기 버튼을 클릭하면 클립보드에 초대 코드를 복사하고 2초 동안 완료 상태를 보여줘야 한다', async () => {
    vi.useFakeTimers();
    writeTextMock.mockResolvedValue(undefined);

    render(<CreateRoomResult inviteCode="SYNC-5678" />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '초대 코드 복사하기' }));
    });

    expect(writeTextMock).toHaveBeenCalledWith('SYNC-5678');
    expect(screen.getByRole('button', { name: '초대 코드 복사 완료' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByRole('button', { name: '초대 코드 복사하기' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '초대 코드 복사 완료' })).not.toBeInTheDocument();

    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });
});
