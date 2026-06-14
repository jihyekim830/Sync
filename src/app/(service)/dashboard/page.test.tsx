import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';

import Dashboard from '@/app/(service)/dashboard/page';

describe('Dashboard page', () => {
  it('채팅방 생성 버튼을 클릭하면 채팅방 생성 모달을 열어야 한다', () => {
    render(<Dashboard />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 생성' }));

    expect(screen.getByRole('dialog', { name: '채팅방 생성' })).toBeInTheDocument();
    expect(screen.getByLabelText('채팅방 이름')).toBeInTheDocument();
  });

  it('채팅방 이름 없이 생성 버튼을 클릭하면 오류 메시지를 노출해야 한다', () => {
    render(<Dashboard />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 생성' }));
    const dialog = screen.getByRole('dialog', { name: '채팅방 생성' });

    fireEvent.click(within(dialog).getByRole('button', { name: '채팅방 생성' }));

    expect(screen.getByText('채팅방 이름을 입력해 주세요.')).toBeInTheDocument();
    expect(screen.getByLabelText('채팅방 이름')).toHaveAttribute('aria-invalid', 'true');
  });
});
