import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { type User } from '@/entities/user/model/schema';
import { useUserStore } from '@/entities/user/model/store';
import LoginForm from '@/features/login/ui/LoginForm';

const VALID_EMAIL = 'user@example.com';
const VALID_PASSWORD = 'password123!';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace,
  }),
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useActionState: vi.fn(),
  };
});

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUserStore.getState().clearUser();
    vi.mocked(useActionState).mockReturnValue([
      { status: 'idle', data: null, message: '' },
      vi.fn(),
      false,
    ]);
  });

  describe('정보 입력 상태에 따른 버튼 활성화 여부', () => {
    it('이메일과 비밀번호를 모두 입력하지 않으면 로그인 버튼을 비활성화한다', () => {
      render(<LoginForm />);

      expect(screen.getByRole('button', { name: '로그인' })).toBeDisabled();
    });

    it('이메일만 입력하고 비밀번호가 비어있으면 로그인 버튼을 비활성화한다', () => {
      render(<LoginForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });

      expect(screen.getByRole('button', { name: '로그인' })).toBeDisabled();
    });

    it('비밀번호만 입력하고 이메일이 비어있으면 로그인 버튼을 비활성화한다', () => {
      render(<LoginForm />);

      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: VALID_PASSWORD } });

      expect(screen.getByRole('button', { name: '로그인' })).toBeDisabled();
    });

    it('이메일이 공백(whitespace)인 경우 로그인 버튼을 비활성화한다', () => {
      render(<LoginForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: '   ' } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: VALID_PASSWORD } });

      expect(screen.getByRole('button', { name: '로그인' })).toBeDisabled();
    });

    it('비밀번호가 공백(whitespace)인 경우 로그인 버튼을 비활성화한다', () => {
      render(<LoginForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: '   ' } });

      expect(screen.getByRole('button', { name: '로그인' })).toBeDisabled();
    });

    it('이메일과 비밀번호를 모두 입력하면 로그인 버튼을 활성화한다', () => {
      render(<LoginForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: VALID_PASSWORD } });

      expect(screen.getByRole('button', { name: '로그인' })).toBeEnabled();
    });
  });

  describe('진행 상태 및 에러 피드백', () => {
    it('로그인이 진행 중이면 입력 필드와 버튼을 비활성화하고 로딩 문구를 표시한다', () => {
      vi.mocked(useActionState).mockReturnValue([
        { status: 'idle', data: null, message: '' },
        vi.fn(),
        true,
      ]);

      render(<LoginForm />);

      expect(screen.getByLabelText('이메일')).toBeDisabled();
      expect(screen.getByLabelText('비밀번호')).toBeDisabled();
      expect(screen.getByRole('button', { name: '로그인 중' })).toBeDisabled();
    });

    it('로그인 실패 시 에러 알림을 표시하고 입력창에 에러 스타일을 적용한다', () => {
      vi.mocked(useActionState).mockReturnValue([
        { status: 'error', data: null, message: '에러 발생' },
        vi.fn(),
        false,
      ]);

      render(<LoginForm />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByLabelText('이메일')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('비밀번호')).toHaveAttribute('aria-invalid', 'true');
    });

    it('로그인 성공 시 유저 정보를 스토어에 저장하고 대시보드로 이동한다', () => {
      const mockUser: User = {
        id: 'user-123',
        nickname: 'testuser',
        email: VALID_EMAIL,
        profileImg: null,
        createdAt: new Date(),
      };

      vi.mocked(useActionState).mockReturnValue([
        { status: 'success', data: mockUser, message: '' },
        vi.fn(),
        false,
      ]);

      render(<LoginForm />);

      expect(useUserStore.getState().user).toEqual(mockUser);
      expect(replace).toHaveBeenCalledWith('/dashboard');
    });
  });
});
