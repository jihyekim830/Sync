import { beforeEach, describe, expect, it, vi } from 'vitest';

import logoutAction from '@/features/logout/api/logoutAction';
import { createServerClient } from '@/shared/lib/supabase/server';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

describe('logoutAction', () => {
  const signOut = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { signOut },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
  });

  describe('로그아웃 성공', () => {
    it('로그아웃에 성공하면 성공 상태를 반환해야 한다', async () => {
      signOut.mockResolvedValue({ error: null });

      const result = await logoutAction();

      expect(signOut).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });
  });

  describe('로그아웃 실패', () => {
    it('로그아웃에 실패하면 에러를 반환해야 한다', async () => {
      signOut.mockResolvedValue({
        error: { message: 'Sign out failed' },
      });

      const result = await logoutAction();

      expect(signOut).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
    });
  });
});
