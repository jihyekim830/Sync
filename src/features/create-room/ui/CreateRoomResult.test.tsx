import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { MOCK_ROOM_ID } from '@/entities/room-member/model/mock';
import CreateRoomResult from '@/features/create-room/ui/CreateRoomResult';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push,
  }),
}));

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

  it('생성 완료 안내와 초대 코드, 입장 버튼을 렌더링해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode="SYNC-1234" />);

    expect(screen.getByRole('status')).toHaveTextContent('채팅방이 생성되었습니다.');
    expect(screen.getByLabelText('채팅방 생성 완료')).toBeInTheDocument();
    expect(screen.getByText('SYNC-1234')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '초대 코드 복사하기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '채팅방 입장' })).toBeInTheDocument();
  });

  it('초대 코드 복사하기 버튼을 클릭하면 클립보드에 초대 코드를 복사하고 2초 동안 완료 상태를 보여줘야 한다', async () => {
    vi.useFakeTimers();
    writeTextMock.mockResolvedValue(undefined);

    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode="SYNC-5678" />);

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

  it('채팅방 입장 버튼을 클릭하면 생성된 채팅방으로 이동해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode="SYNC-1234" />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(push).toHaveBeenCalledWith(`/rooms/${MOCK_ROOM_ID}`);
  });

  it('채팅방 입장이 진행 중이면 버튼을 비활성화하고 진행 상태 문구를 표시해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode="SYNC-1234" />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(screen.getByRole('button', { name: '입장 중' })).toBeDisabled();
  });

  it('채팅방 입장 버튼을 클릭하면 onLoadingChange 콜백을 호출해야 한다', () => {
    const onLoadingChange = vi.fn();

    render(
      <CreateRoomResult
        roomId={MOCK_ROOM_ID}
        inviteCode="SYNC-1234"
        onLoadingChange={onLoadingChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(onLoadingChange).toHaveBeenLastCalledWith(true);
  });
});
