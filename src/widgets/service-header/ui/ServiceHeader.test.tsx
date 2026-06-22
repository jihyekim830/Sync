import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { ServiceHeader } from '@/widgets/service-header';

describe('Header', () => {
  it('햄버거 버튼을 클릭하면 모바일 메뉴를 열어야 한다', () => {
    render(<ServiceHeader />);

    const menuButton = screen.getByRole('button', { name: '모바일 메뉴 열기' });
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: '모바일 메뉴' })).not.toBeInTheDocument();

    fireEvent.click(menuButton);

    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    const mobileMenu = screen.getByRole('navigation', { name: '모바일 메뉴' });
    expect(mobileMenu).toBeInTheDocument();
    expect(within(mobileMenu).getByRole('link', { name: '홈' })).toBeInTheDocument();
    expect(within(mobileMenu).getByRole('link', { name: '마이페이지' })).toBeInTheDocument();
  });
});
