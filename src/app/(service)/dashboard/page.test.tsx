import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import Dashboard from '@/app/(service)/dashboard/page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

describe('Dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('채팅방 생성 버튼을 클릭하면 채팅방 생성 모달을 열어야 한다', () => {
    render(<Dashboard />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 생성' }));

    expect(screen.getByRole('dialog', { name: '채팅방 생성' })).toBeInTheDocument();
  });

  it('채팅방 입장 버튼을 클릭하면 채팅방 입장 모달을 열어야 한다', () => {
    render(<Dashboard />);

    fireEvent.click(screen.getByRole('button', { name: '채팅방 입장' }));

    expect(screen.getByRole('dialog', { name: '채팅방 입장' })).toBeInTheDocument();
  });
});
