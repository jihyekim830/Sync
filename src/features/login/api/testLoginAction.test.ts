import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { selectUserById } from '@/entities/user/api/db-queries';
import { createMockRawUser, createMockUser } from '@/entities/user/model/mock';
import testLoginAction from '@/features/login/api/testLoginAction';
import { TESTER } from '@/features/login/model/types';
import { createServerClient } from '@/shared/lib/supabase/server';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';

const TESTER_1_EMAIL = 'tester1@example.com';
const TESTER_1_PASSWORD = 'tester1-password';
const TESTER_2_EMAIL = 'tester2@example.com';
const TESTER_2_PASSWORD = 'tester2-password';

const MOCK_RAW_USER = createMockRawUser();

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/user/api/db-queries', () => ({
  selectUserById: vi.fn(),
}));

describe('testLoginAction', () => {
  const signInWithPassword = vi.fn();
  const signOut = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('TEST_USER_1_EMAIL', TESTER_1_EMAIL);
    vi.stubEnv('TEST_USER_1_PASSWORD', TESTER_1_PASSWORD);
    vi.stubEnv('TEST_USER_2_EMAIL', TESTER_2_EMAIL);
    vi.stubEnv('TEST_USER_2_PASSWORD', TESTER_2_PASSWORD);

    vi.mocked(createServerClient).mockResolvedValue({
      auth: { signInWithPassword, signOut },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('테스트 계정 선택', () => {
    it.each([
      { tester: TESTER.TESTER_1, email: TESTER_1_EMAIL, password: TESTER_1_PASSWORD },
      { tester: TESTER.TESTER_2, email: TESTER_2_EMAIL, password: TESTER_2_PASSWORD },
    ])('$tester에 해당하는 계정으로 인증을 요청해야 한다', async ({ tester, email, password }) => {
      signInWithPassword.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: MOCK_RAW_USER,
        error: null,
      });

      await testLoginAction(tester);

      expect(signInWithPassword).toHaveBeenCalledWith({ email, password });
    });
  });

  describe('테스트 로그인 성공', () => {
    it('인증에 성공하면 유저 정보를 반환해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: MOCK_RAW_USER,
        error: null,
      });

      const result = await testLoginAction(TESTER.TESTER_1);

      expect(selectUserById).toHaveBeenCalledWith({ id: MOCK_RAW_USER.id });
      expect(result).toEqual({
        status: 'success',
        data: createMockUser(),
        error: null,
      });
    });
  });

  describe('테스트 로그인 실패', () => {
    it('인증에 실패하면 에러를 반환해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: null },
        error: { message: 'Invalid login credentials' },
      });

      const result = await testLoginAction(TESTER.TESTER_1);

      expect(result).toEqual({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
    });

    it('유저 정보 조회에 실패하면 에러를 반환하고 로그아웃해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: null,
        error: { message: 'DB connection error' },
      });

      const result = await testLoginAction(TESTER.TESTER_1);

      expect(result).toEqual({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
      expect(signOut).toHaveBeenCalledTimes(1);
    });

    it('유저 정보가 존재하지 않으면 에러를 반환하고 로그아웃해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: null,
        error: null,
      });

      const result = await testLoginAction(TESTER.TESTER_1);

      expect(result).toEqual({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
      expect(signOut).toHaveBeenCalledTimes(1);
    });
  });
});
