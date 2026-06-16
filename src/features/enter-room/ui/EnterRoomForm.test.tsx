import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import EnterRoomForm from '@/features/enter-room/ui/EnterRoomForm';

describe('EnterRoomForm', () => {
  it('초대 코드를 입력하지 않고 채팅방 입장 버튼을 클릭하면 오류 메시지를 노출해야 한다', () => {
    render(<EnterRoomForm />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(screen.getByText('초대 코드를 입력해 주세요.')).toBeInTheDocument();
    expect(screen.getByLabelText('초대 코드')).toHaveAttribute('aria-invalid', 'true');
  });
});
