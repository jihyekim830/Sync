import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import CreateRoomForm from '@/features/create-room/ui/CreateRoomForm';
import { AUTH_REDIRECT_REASON } from '@/shared/model/auth';
import { AUTH_UNAUTHORIZED_ERROR } from '@/shared/model/error';

const replace = vi.fn();

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useActionState: vi.fn(),
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace,
  }),
}));

describe('CreateRoomForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('채팅방 생성이 진행 중이면 입력창과 버튼을 비활성화하고 진행 상태 문구를 표시해야 한다', () => {
    const isPending = true;
    vi.mocked(useActionState).mockReturnValue([
      { status: 'idle', data: null, error: null },
      vi.fn(),
      isPending,
    ]);

    render(<CreateRoomForm />);

    expect(screen.getByLabelText('채팅방 이름')).toBeDisabled();
    expect(screen.getByRole('button', { name: '생성 중' })).toBeDisabled();
  });

  it('채팅방 생성이 성공하면 CreateRoomResult를 렌더링해야 한다', () => {
    const inviteCode = 'SYNC-9999';

    vi.mocked(useActionState).mockReturnValue([
      {
        status: 'success',
        data: {
          id: 'room-id',
          inviteCode,
        },
        error: null,
      },
      vi.fn(),
      false,
    ]);

    render(<CreateRoomForm />);

    expect(screen.getByLabelText('채팅방 생성 완료')).toBeInTheDocument();
    expect(screen.getByText(inviteCode)).toBeInTheDocument();
  });

  it('비로그인 유저가 채팅방 생성을 시도하면 로그인 페이지로 리다이렉트해야 한다', () => {
    vi.mocked(useActionState).mockReturnValue([
      {
        status: 'error',
        data: null,
        error: AUTH_UNAUTHORIZED_ERROR,
      },
      vi.fn(),
      false,
    ]);

    render(<CreateRoomForm />);

    expect(replace).toHaveBeenCalledWith(`/login?reason=${AUTH_REDIRECT_REASON.SESSION_EXPIRED}`);
  });

  it('채팅방 생성 진행 상태에 따라 onLoadingChange 콜백을 호출해야 한다', () => {
    const onLoadingChange = vi.fn();
    let isPending = true;

    vi.mocked(useActionState).mockReturnValue([
      { status: 'idle', data: null, error: null },
      vi.fn(),
      isPending,
    ]);

    const { rerender } = render(<CreateRoomForm onLoadingChange={onLoadingChange} />);
    expect(onLoadingChange).toHaveBeenLastCalledWith(true);

    isPending = false;
    vi.mocked(useActionState).mockReturnValue([
      { status: 'error', data: null, error: AUTH_UNAUTHORIZED_ERROR },
      vi.fn(),
      isPending,
    ]);

    rerender(<CreateRoomForm onLoadingChange={onLoadingChange} />);
    expect(onLoadingChange).toHaveBeenLastCalledWith(false);
  });
});
