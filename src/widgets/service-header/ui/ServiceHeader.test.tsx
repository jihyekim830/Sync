import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { ServiceHeader } from '@/widgets/service-header';

describe('ServiceHeader', () => {
  describe('데스크탑 뷰', () => {
    it('사용자 메뉴 버튼을 클릭하면 팝오버 메뉴를 열어야 한다', () => {
      render(<ServiceHeader />);

      const triggerButton = screen.getByRole('button', { name: '사용자 메뉴 열기' });
      expect(triggerButton).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(triggerButton);

      expect(triggerButton).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('모바일 뷰', () => {
    it('모바일 메뉴 버튼을 클릭하면 모바일 메뉴를 열어야 한다', () => {
      render(<ServiceHeader />);

      const menuButton = screen.getByRole('button', { name: '모바일 메뉴 열기' });
      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('navigation', { name: '모바일 메뉴' })).not.toBeInTheDocument();

      fireEvent.click(menuButton);

      expect(menuButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('navigation', { name: '모바일 메뉴' })).toBeInTheDocument();
    });
  });
});
