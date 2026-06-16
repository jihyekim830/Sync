import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import EnterRoomModal from '@/features/enter-room/ui/EnterRoomModal';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

describe('EnterRoomModal', () => {
  it('채팅방 입장 버튼을 클릭하면 초대 코드 입력 폼이 있는 모달을 열어야 한다', () => {
    render(<EnterRoomModal />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(screen.getByRole('dialog', { name: '채팅방 입장' })).toBeInTheDocument();
    expect(screen.getByLabelText('초대 코드')).toBeInTheDocument();
  });
});
