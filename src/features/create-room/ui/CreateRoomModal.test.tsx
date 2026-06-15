import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import CreateRoomModal from '@/features/create-room/ui/CreateRoomModal';

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useActionState: vi.fn(),
  };
});

describe('CreateRoomModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('채팅방 생성 버튼을 클릭하면 채팅방 생성 폼이 있는 모달을 열어야 한다', () => {
    vi.mocked(useActionState).mockReturnValue([{ status: 'idle', data: null }, vi.fn(), false]);

    render(<CreateRoomModal />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 생성' }));

    expect(screen.getByRole('dialog', { name: '채팅방 생성' })).toBeInTheDocument();
    expect(screen.getByLabelText('채팅방 이름')).toBeInTheDocument();
  });
});
