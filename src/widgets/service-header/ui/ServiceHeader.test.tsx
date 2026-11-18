import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { useLogout } from '@/features/logout';
import { ServiceHeader } from '@/widgets/service-header';

vi.mock('@/features/logout', () => ({
  useLogout: vi.fn(),
}));

describe('ServiceHeader', () => {
  const mockLogout = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLogout).mockReturnValue({
      logout: mockLogout,
      isPending: false,
    });
  });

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

  describe('로그아웃 기능', () => {
    it('로그아웃 버튼을 클릭하면 logout 함수를 호출해야 한다', () => {
      render(<ServiceHeader />);

      fireEvent.click(screen.getByRole('button', { name: '사용자 메뉴 열기' }));

      const logoutButton = screen.getByRole('button', { name: '로그아웃' });
      fireEvent.click(logoutButton);

      expect(mockLogout).toHaveBeenCalledTimes(1);
    });

    it('로그아웃 진행 중에는 로그아웃 버튼이 비활성화되어야 한다', () => {
      vi.mocked(useLogout).mockReturnValue({
        logout: mockLogout,
        isPending: true,
      });

      render(<ServiceHeader />);
      fireEvent.click(screen.getByRole('button', { name: '사용자 메뉴 열기' }));

      const logoutButton = screen.getByRole('button', { name: '로그아웃' });
      expect(logoutButton).toBeDisabled();
    });
  });

  describe('회원탈퇴 모달', () => {
    it('데스크탑 유저 메뉴에서 회원탈퇴 버튼을 클릭하면 확인 모달이 열려야 한다', () => {
      render(<ServiceHeader />);

      fireEvent.click(screen.getByRole('button', { name: '사용자 메뉴 열기' }));
      fireEvent.click(screen.getByRole('button', { name: '회원탈퇴' }));

      expect(screen.getByRole('dialog', { name: '회원탈퇴' })).toBeInTheDocument();
    });

    it('모바일 메뉴에서 회원탈퇴 버튼을 클릭하면 확인 모달이 열려야 한다', () => {
      render(<ServiceHeader />);

      fireEvent.click(screen.getByRole('button', { name: '모바일 메뉴 열기' }));
      fireEvent.click(screen.getByRole('button', { name: '회원탈퇴' }));

      expect(screen.getByRole('dialog', { name: '회원탈퇴' })).toBeInTheDocument();
    });

    it('확인 모달에서 취소 버튼을 클릭하면 모달이 닫혀야 한다', () => {
      render(<ServiceHeader />);

      fireEvent.click(screen.getByRole('button', { name: '사용자 메뉴 열기' }));
      fireEvent.click(screen.getByRole('button', { name: '회원탈퇴' }));

      expect(screen.getByRole('dialog', { name: '회원탈퇴' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '취소' }));

      expect(screen.queryByRole('dialog', { name: '회원탈퇴' })).not.toBeInTheDocument();
    });
  });
});
