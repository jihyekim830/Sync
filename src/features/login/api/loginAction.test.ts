import { beforeEach, describe, expect, it, vi } from 'vitest';

import loginAction from '@/features/login/api/loginAction';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';

const VALID_EMAIL = 'user@example.com';
const VALID_PASSWORD = 'valid-password';

const { redirect } = vi.hoisted(() => ({ redirect: vi.fn() }));

vi.mock('next/navigation', () => ({ redirect }));

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

describe('loginAction', () => {
  const previousState: ActionState<null> = { status: 'idle', data: null };
  const signInWithPassword = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { signInWithPassword },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
  });

  describe('입력값 검증', () => {
    it.each([null, '', '   '])(
      '이메일이 %p이면 인증 요청 없이 오류를 반환해야 한다',
      async (email) => {
        const formData = new FormData();
        formData.set('password', VALID_PASSWORD);
        if (email !== null) formData.set('email', email);

        const result = await loginAction(previousState, formData);

        expect(result).toMatchObject({ status: 'error', data: null });
        expect(signInWithPassword).not.toHaveBeenCalled();
      },
    );

    it.each([null, '', '   '])(
      '비밀번호가 %p이면 인증 요청 없이 오류를 반환해야 한다',
      async (password) => {
        const formData = new FormData();
        formData.set('email', VALID_EMAIL);
        if (password !== null) formData.set('password', password);

        const result = await loginAction(previousState, formData);

        expect(result).toMatchObject({ status: 'error', data: null });
        expect(signInWithPassword).not.toHaveBeenCalled();
      },
    );
  });

  describe('로그인 성공', () => {
    it('인증에 성공하면 대시보드로 리다이렉트해야 한다', async () => {
      signInWithPassword.mockResolvedValue({ data: { user: { id: 'user-id' } }, error: null });
      const formData = new FormData();
      formData.set('email', VALID_EMAIL);
      formData.set('password', VALID_PASSWORD);

      await loginAction(previousState, formData);

      expect(signInWithPassword).toHaveBeenCalledWith({
        email: VALID_EMAIL,
        password: VALID_PASSWORD,
      });
      expect(redirect).toHaveBeenCalledWith('/dashboard');
    });
  });

  describe('로그인 실패', () => {
    it('인증에 실패하면 에러 상태를 반환해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: null },
        error: { message: '인증 실패' },
      });
      const formData = new FormData();
      formData.set('email', VALID_EMAIL);
      formData.set('password', VALID_PASSWORD);

      const result = await loginAction(previousState, formData);

      expect(result).toMatchObject({ status: 'error', data: null });
      expect(redirect).not.toHaveBeenCalled();
    });
  });
});
