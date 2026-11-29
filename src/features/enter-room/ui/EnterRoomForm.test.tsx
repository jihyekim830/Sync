import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import EnterRoomForm from '@/features/enter-room/ui/EnterRoomForm';
import { AUTH_REDIRECT_REASON } from '@/shared/model/auth';
import { AUTH_UNAUTHORIZED_ERROR } from '@/shared/model/error';

const push = vi.fn();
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
    push,
    replace,
  }),
}));

describe('EnterRoomForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('채팅방 입장이 진행 중이면 버튼을 비활성화하고 진행 상태 문구를 보여야 한다', () => {
    const isPending = true;

    vi.mocked(useActionState).mockReturnValue([
      { status: 'idle', data: null, error: null },
      vi.fn(),
      isPending,
    ]);

    render(<EnterRoomForm />);

    expect(screen.getByRole('button', { name: '입장 중' })).toBeDisabled();
  });

  it('채팅방 입장에 성공하면 해당 채팅방으로 리다이렉트해야 한다', () => {
    const roomId = '12345678-1234-4321-abcd-123456789abc';

    vi.mocked(useActionState).mockReturnValue([
      {
        status: 'success',
        data: { id: roomId },
        error: null,
      },
      vi.fn(),
      false,
    ]);

    render(<EnterRoomForm />);

    expect(push).toHaveBeenCalledWith(`/rooms/${roomId}`);
  });

  it('채팅방 입장에 성공한 이후에도 입력창과 버튼을 비활성화하고 진행 상태 문구를 유지해야 한다', () => {
    const roomId = '12345678-1234-4321-abcd-123456789abc';
    const isPending = false;

    vi.mocked(useActionState).mockReturnValue([
      {
        status: 'success',
        data: { id: roomId },
        error: null,
      },
      vi.fn(),
      isPending,
    ]);

    render(<EnterRoomForm />);

    expect(screen.getByLabelText('초대 코드')).toBeDisabled();
    expect(screen.getByRole('button', { name: '입장 중' })).toBeDisabled();
  });

  it('입장 진행 상태에 따라 onLoadingChange 콜백을 호출해야 한다', () => {
    const onLoadingChange = vi.fn();
    let isPending = true;

    vi.mocked(useActionState).mockReturnValue([
      { status: 'idle', data: null, error: null },
      vi.fn(),
      isPending,
    ]);

    const { rerender } = render(<EnterRoomForm onLoadingChange={onLoadingChange} />);
    expect(onLoadingChange).toHaveBeenLastCalledWith(true);

    isPending = false;
    vi.mocked(useActionState).mockReturnValue([
      { status: 'error', data: null, error: AUTH_UNAUTHORIZED_ERROR },
      vi.fn(),
      isPending,
    ]);

    rerender(<EnterRoomForm onLoadingChange={onLoadingChange} />);
    expect(onLoadingChange).toHaveBeenLastCalledWith(false);
  });

  it('비로그인 유저가 채팅방 입장을 시도하면 로그인 페이지로 리다이렉트해야 한다', () => {
    vi.mocked(useActionState).mockReturnValue([
      {
        status: 'error',
        data: null,
        error: AUTH_UNAUTHORIZED_ERROR,
      },
      vi.fn(),
      false,
    ]);

    render(<EnterRoomForm />);

    expect(replace).toHaveBeenCalledWith(`/login?reason=${AUTH_REDIRECT_REASON.SESSION_EXPIRED}`);
  });
});
