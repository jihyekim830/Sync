import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import Dashboard from '@/app/(service)/dashboard/page';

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

describe('Dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useActionState).mockReturnValue([{ status: 'idle', data: null }, vi.fn(), false]);
  });

  it('인사말과 서비스 소개 텍스트를 올바르게 렌더링해야 한다', () => {
    render(<Dashboard />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      '오늘의 대화를 시작해 볼까요?',
    );
    expect(screen.getByText(/새로운 채팅방을 만들거나 초대받은 방에 들어가서/)).toBeInTheDocument();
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
