import { beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from '@/app/api/auth/refresh/route';
import { createServerClient } from '@/shared/lib/supabase/server';
import { AUTH_SESSION_EXPIRED_ERROR } from '@/shared/model/error';

const { refreshSession } = vi.hoisted(() => ({ refreshSession: vi.fn() }));

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

describe('POST /api/auth/refresh', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { refreshSession },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
  });

  describe('성공 케이스', () => {
    it('리프레시 토큰이 유효하면 토큰을 갱신하고 200을 반환한다', async () => {
      refreshSession.mockResolvedValue({
        data: { session: { access_token: 'new-access-token' } },
        error: null,
      });

      const response = await POST();

      expect(refreshSession).toHaveBeenCalledOnce();
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ success: true });
    });
  });

  describe('실패 케이스', () => {
    it('리프레시 토큰이 없거나 유효하지 않으면 401을 반환한다', async () => {
      refreshSession.mockResolvedValue({
        data: { session: null },
        error: { message: 'Refresh token has expired' },
      });

      const response = await POST();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: AUTH_SESSION_EXPIRED_ERROR });
    });
  });
});
