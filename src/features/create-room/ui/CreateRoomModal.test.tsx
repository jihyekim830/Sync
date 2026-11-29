import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import CreateRoomModal from '@/features/create-room/ui/CreateRoomModal';

vi.mock('@/features/create-room/ui/CreateRoomForm', () => ({
  default: () => <div data-testid="create-room-form">채팅방 생성 폼</div>,
}));

describe('CreateRoomModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('채팅방 생성 버튼을 클릭하면 채팅방 생성 폼이 있는 모달을 열어야 한다', () => {
    render(<CreateRoomModal />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 생성' }));

    expect(screen.getByRole('dialog', { name: '채팅방 생성' })).toBeInTheDocument();
    expect(screen.getByTestId('create-room-form')).toBeInTheDocument();
  });
});
