import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import CreateRoomForm from '@/features/create-room/ui/CreateRoomForm';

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
});
