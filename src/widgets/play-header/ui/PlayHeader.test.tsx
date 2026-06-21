import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { PlayHeader } from '@/widgets/play-header';

describe('PlayHeader', () => {
  it('모바일 사이드바 버튼으로 사이드바 Sheet를 열고 닫을 수 있어야 한다', () => {
    render(<PlayHeader />);

    const openButton = screen.getByRole('button', { name: '모바일 사이드바 열기' });

    expect(
      screen.queryByRole('dialog', { name: '모바일 채팅방 사이드바' }),
    ).not.toBeInTheDocument();
    expect(openButton).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(openButton);

    expect(openButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: '모바일 채팅방 사이드바' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '시트 닫기' }));

    expect(
      screen.queryByRole('dialog', { name: '모바일 채팅방 사이드바' }),
    ).not.toBeInTheDocument();
    expect(openButton).toHaveAttribute('aria-expanded', 'false');
  });

  it('Escape 키로 모바일 사이드바 Sheet를 닫아야 한다', () => {
    render(<PlayHeader />);

    const openButton = screen.getByRole('button', { name: '모바일 사이드바 열기' });
    fireEvent.click(openButton);

    expect(screen.getByRole('dialog', { name: '모바일 채팅방 사이드바' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(
      screen.queryByRole('dialog', { name: '모바일 채팅방 사이드바' }),
    ).not.toBeInTheDocument();
  });

  it('모바일 기타 기능 메뉴를 열면 action을 노출하고 action 클릭 후 닫아야 한다', () => {
    render(<PlayHeader />);

    const menuButton = screen.getByRole('button', { name: '기타 기능 메뉴 열기' });

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('초대코드 복사')).not.toBeInTheDocument();

    fireEvent.click(menuButton);

    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('초대코드 복사')).toBeInTheDocument();

    fireEvent.click(screen.getByText('초대코드 복사'));

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('초대코드 복사')).not.toBeInTheDocument();
  });
});
