import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import EnterRoomForm from '@/features/enter-room/ui/EnterRoomForm';

const push = vi.fn();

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
  }),
}));

describe('EnterRoomForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('서버 액션에서 오류가 반환되면 초대 코드 입력창 하단에 오류 메시지를 노출해야 한다', () => {
    vi.mocked(useActionState).mockReturnValue([
      { status: 'error', data: null, message: '유효하지 않은 초대 코드입니다.' },
      vi.fn(),
      false,
    ]);

    render(<EnterRoomForm />);

    expect(screen.getByText('유효하지 않은 초대 코드입니다.')).toBeInTheDocument();
    expect(screen.getByLabelText('초대 코드')).toHaveAttribute('aria-invalid', 'true');
  });

  it('채팅방 입장이 진행 중이면 버튼을 비활성화하고 진행 상태 문구를 보여야 한다', () => {
    vi.mocked(useActionState).mockReturnValue([{ status: 'idle', data: null }, vi.fn(), true]);

    render(<EnterRoomForm />);

    expect(screen.getByRole('button', { name: '입장 중' })).toBeDisabled();
  });

  it('채팅방 입장이 성공하면 반환된 id 경로로 이동해야 한다', () => {
    vi.mocked(useActionState).mockReturnValue([
      {
        status: 'success',
        data: { id: '12345678-1234-4321-abcd-123456789abc' },
      },
      vi.fn(),
      false,
    ]);

    render(<EnterRoomForm />);

    expect(push).toHaveBeenCalledWith('/room/12345678-1234-4321-abcd-123456789abc');
  });
});
