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

  it('기본 상태에서는 채팅방 이름 입력창과 생성 버튼을 렌더링해야 한다', () => {
    vi.mocked(useActionState).mockReturnValue([{ status: 'idle', data: null }, vi.fn(), false]);

    render(<CreateRoomForm />);

    expect(screen.getByLabelText('채팅방 이름')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '채팅방 생성' })).toBeInTheDocument();
  });

  it('채팅방 생성이 성공하면 CreateRoomResult를 렌더링해야 한다', () => {
    vi.mocked(useActionState).mockReturnValue([
      {
        status: 'success',
        data: {
          id: 'room-id',
          inviteCode: 'SYNC-9999',
        },
      },
      vi.fn(),
      false,
    ]);

    render(<CreateRoomForm />);

    expect(screen.getByRole('status')).toHaveTextContent('채팅방이 생성되었습니다.');
    expect(screen.getByText('SYNC-9999')).toBeInTheDocument();
    expect(screen.queryByLabelText('채팅방 이름')).not.toBeInTheDocument();
  });
});
