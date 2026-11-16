import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { MOCK_ROOM_ID, MOCK_ROOM_INVITE_CODE } from '@/entities/room/model/mock';
import CreateRoomResult from '@/features/create-room/ui/CreateRoomResult';
import useClipboard from '@/shared/lib/useClipboard';
import { toast } from '@/shared/ui/Toast';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push,
  }),
}));

vi.mock('@/shared/lib/useClipboard', () => ({
  default: vi.fn(),
}));

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('CreateRoomResult', () => {
  const mockCopy = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useClipboard).mockReturnValue({
      isCopied: false,
      copy: mockCopy,
    });
  });

  it('생성 완료 안내와 초대 코드, 입장 버튼을 렌더링해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode={MOCK_ROOM_INVITE_CODE} />);

    expect(screen.getByRole('status')).toHaveTextContent('채팅방이 생성되었습니다.');
    expect(screen.getByLabelText('채팅방 생성 완료')).toBeInTheDocument();
    expect(screen.getByText(MOCK_ROOM_INVITE_CODE)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '초대 코드 복사하기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '채팅방 입장' })).toBeInTheDocument();
  });

  it('초대 코드 복사하기 버튼을 클릭하면 copy 함수를 호출해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode={MOCK_ROOM_INVITE_CODE} />);

    fireEvent.click(screen.getByRole('button', { name: '초대 코드 복사하기' }));

    expect(mockCopy).toHaveBeenCalledWith(MOCK_ROOM_INVITE_CODE);
  });

  it('초대 코드 복사가 완료되면 버튼에 복사 완료 상태를 표시해야 한다', () => {
    vi.mocked(useClipboard).mockReturnValue({
      isCopied: true,
      copy: mockCopy,
    });

    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode={MOCK_ROOM_INVITE_CODE} />);

    expect(screen.getByRole('button', { name: '초대 코드 복사 완료' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '초대 코드 복사하기' })).not.toBeInTheDocument();
  });

  it('초대 코드 복사에 성공하면 성공 토스트를 노출해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode={MOCK_ROOM_INVITE_CODE} />);

    const params = vi.mocked(useClipboard).mock.calls[0]?.[0];
    params?.onSuccess?.();

    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it('초대 코드 복사에 실패하면 실패 토스트를 노출해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode={MOCK_ROOM_INVITE_CODE} />);

    const params = vi.mocked(useClipboard).mock.calls[0]?.[0];
    params?.onError?.(new Error('복사 실패'));

    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('채팅방 입장 버튼을 클릭하면 생성된 채팅방으로 이동해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode={MOCK_ROOM_INVITE_CODE} />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(push).toHaveBeenCalledWith(`/rooms/${MOCK_ROOM_ID}`);
  });

  it('채팅방 입장이 진행 중이면 버튼을 비활성화하고 진행 상태 문구를 표시해야 한다', () => {
    render(<CreateRoomResult roomId={MOCK_ROOM_ID} inviteCode={MOCK_ROOM_INVITE_CODE} />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(screen.getByRole('button', { name: '입장 중' })).toBeDisabled();
  });

  it('채팅방 입장 버튼을 클릭하면 onLoadingChange 콜백을 호출해야 한다', () => {
    const onLoadingChange = vi.fn();

    render(
      <CreateRoomResult
        roomId={MOCK_ROOM_ID}
        inviteCode={MOCK_ROOM_INVITE_CODE}
        onLoadingChange={onLoadingChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(onLoadingChange).toHaveBeenLastCalledWith(true);
  });
});
