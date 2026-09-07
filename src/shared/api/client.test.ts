import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/api/client';
import { AUTH_UNAUTHORIZED_ERROR, INTERNAL_SERVER_ERROR } from '@/shared/model/error';

describe('apiClient', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('location', { href: '' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  describe('기본 HTTP 요청 및 응답 처리', () => {
    it('기본 옵션과 호출자가 전달한 옵션이 올바르게 병합되어 요청되어야 한다', async () => {
      fetchMock.mockResolvedValue(Response.json({ id: 'message-1' }));

      await apiClient.post(
        '/api/messages',
        { content: '안녕하세요' },
        {
          credentials: 'include',
          headers: { 'X-Request-Id': 'request-1' },
        },
      );

      expect(fetchMock).toHaveBeenCalledWith('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ content: '안녕하세요' }),
        cache: 'no-store',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Request-Id': 'request-1',
        },
      });
    });

    it('요청이 성공하면 응답 데이터를 JSON 형식으로 반환해야 한다', async () => {
      const responseBody = { id: 'message-1', content: '안녕하세요' };
      fetchMock.mockResolvedValue(Response.json(responseBody));

      await expect(apiClient.get<typeof responseBody>('/api/messages/message-1')).resolves.toEqual(
        responseBody,
      );
    });

    it('401(Unauthorized) 이외의 코드로 요청이 실패하면 에러를 던져야 한다', async () => {
      fetchMock.mockResolvedValue(Response.json({ error: INTERNAL_SERVER_ERROR }, { status: 500 }));

      await expect(apiClient.get('/api/messages')).rejects.toMatchObject(INTERNAL_SERVER_ERROR);
    });
  });

  describe('401(Unauthorized) 응답 시 토큰 갱신 및 직전 요청 재시도 처리', () => {
    it('401(Unauthorized) 수신 시 토큰을 갱신하고 직전 요청을 재시도해야 한다', async () => {
      const responseBody = { id: 'message-1', content: '재시도 성공' };
      fetchMock
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }))
        .mockResolvedValueOnce(Response.json({ success: true }))
        .mockResolvedValueOnce(Response.json(responseBody));

      await expect(apiClient.get<typeof responseBody>('/api/messages/message-1')).resolves.toEqual(
        responseBody,
      );

      expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/messages/message-1', {
        method: 'GET',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
      });
      expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/auth/refresh', { method: 'POST' });
      expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/messages/message-1', {
        method: 'GET',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
      });
    });

    it('토큰 갱신에 실패하면 재시도하지 않고 에러를 던져야 한다', async () => {
      fetchMock
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }))
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }));

      await expect(apiClient.get('/api/messages/message-1')).rejects.toMatchObject(
        AUTH_UNAUTHORIZED_ERROR,
      );

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock).toHaveBeenLastCalledWith('/api/auth/refresh', { method: 'POST' });
    });

    it('토큰 갱신에 성공했으나, 재시도한 요청이 401 응답 시 추가 재시도 없이 에러를 던져야 한다', async () => {
      fetchMock
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }))
        .mockResolvedValueOnce(Response.json({ success: true }))
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }));

      await expect(apiClient.get('/api/messages/message-1')).rejects.toMatchObject(
        AUTH_UNAUTHORIZED_ERROR,
      );

      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/auth/refresh', { method: 'POST' });
    });

    it('동시에 다수의 요청이 401을 수신해도 토큰 갱신은 단 한 번만 수행되어야 한다', async () => {
      const refreshCompleted = Promise.withResolvers<Response>();
      fetchMock
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }))
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }))
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }))
        .mockImplementationOnce(() => refreshCompleted.promise)
        .mockResolvedValueOnce(Response.json({ id: 'message-1' }))
        .mockResolvedValueOnce(Response.json({ id: 'message-2' }))
        .mockResolvedValueOnce(Response.json({ id: 'message-3' }));

      const requests = [
        apiClient.get('/api/messages/message-1'),
        apiClient.get('/api/messages/message-2'),
        apiClient.get('/api/messages/message-3'),
      ];
      const allRequests = Promise.all(requests);

      await vi.waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(4);
        expect(fetchMock).toHaveBeenLastCalledWith('/api/auth/refresh', { method: 'POST' });
      });

      refreshCompleted.resolve(Response.json({ success: true }));

      await expect(allRequests).resolves.toEqual([
        { id: 'message-1' },
        { id: 'message-2' },
        { id: 'message-3' },
      ]);
      expect(fetchMock).toHaveBeenCalledTimes(7);
    });
  });

  describe('토큰 갱신 실패 시 리다이렉트 처리', () => {
    it('토큰 갱신에 실패하면 로그인 페이지(/login)로 리다이렉트해야 한다', async () => {
      fetchMock
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }))
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }));

      await expect(apiClient.get('/api/messages/message-1')).rejects.toThrow();

      expect(window.location.href).toContain('/login');
    });

    it('재시도한 요청이 또 401 응답을 받으면 로그인 페이지(/login)로 리다이렉트해야 한다', async () => {
      fetchMock
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }))
        .mockResolvedValueOnce(Response.json({ success: true }))
        .mockResolvedValueOnce(Response.json({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 }));

      await expect(apiClient.get('/api/messages/message-1')).rejects.toThrow();

      expect(window.location.href).toContain('/login');
    });
  });
});
