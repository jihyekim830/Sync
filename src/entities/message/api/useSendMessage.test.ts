import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import { messageKeys } from '@/entities/message/api/query-keys';
import { sendMessage, uploadMessageImage } from '@/entities/message/api/service.client';
import useSendMessage from '@/entities/message/api/useSendMessage';
import {
  type MessagesInfiniteData,
  type MessageWithUserAndStatus,
} from '@/entities/message/model/types';

vi.mock('@/entities/message/api/service.client', () => ({
  sendMessage: vi.fn(),
  uploadMessageImage: vi.fn(),
}));

describe('useSendMessage', () => {
  const roomId = 'room-123';
  let queryClient: QueryClient;

  const createWrapper = () => {
    function Wrapper({ children }: { children: ReactNode }) {
      return createElement(QueryClientProvider, { client: queryClient }, children);
    }
    return Wrapper;
  };

  const createMockMessage = (
    overrides: Partial<MessageWithUserAndStatus> = {},
  ): MessageWithUserAndStatus => ({
    id: 'prev-1',
    roomId,
    userId: 'user-a',
    content: '기존 메시지',
    type: 'TEXT',
    createdAt: new Date(),
    user: {
      id: 'user-a',
      nickname: '테스트유저',
      profileImg: null,
    },
    ...overrides,
  });

  const createMockCache = (
    messages: MessageWithUserAndStatus[] = [createMockMessage()],
  ): MessagesInfiniteData => ({
    pages: [
      {
        messages,
        nextCursor: null,
        hasMore: false,
      },
    ],
    pageParams: [undefined],
  });

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('TEXT 타입 전송 시 sendMessage API를 호출해야 한다', async () => {
    const { result } = renderHook(() => useSendMessage({ roomId }), { wrapper: createWrapper() });

    result.current.mutate({ id: 'msg-text-1', type: 'TEXT', content: 'hello' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'msg-text-1', type: 'TEXT', content: 'hello', roomId }),
    );
  });

  it('IMAGE 타입 전송 시 이미지를 업로드한 뒤 반환된 URL을 content로 메시지를 전송해야 한다', async () => {
    const mockFile = new File(['image-content'], 'test.png', { type: 'image/png' });
    const mockUploadResult = { imageUrl: 'https://example.com/test.png', storagePath: '' };

    vi.mocked(uploadMessageImage).mockResolvedValue(mockUploadResult);

    const { result } = renderHook(() => useSendMessage({ roomId }), { wrapper: createWrapper() });

    result.current.mutate({ id: 'msg-image-1', type: 'IMAGE', file: mockFile });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(uploadMessageImage).toHaveBeenCalledWith(roomId, mockFile);
    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'msg-image-1',
        type: 'IMAGE',
        content: 'https://example.com/test.png',
        roomId,
      }),
    );
  });

  describe('낙관적 업데이트 (Optimistic Update)', () => {
    it('전송 시작 시(onMutate) 캐시에 임시 메시지를 SENDING 상태로 즉시 추가해야 한다', async () => {
      queryClient.setQueryData(messageKeys.list(roomId), createMockCache());

      vi.mocked(sendMessage).mockReturnValue(new Promise(() => {}));

      const { result } = renderHook(() => useSendMessage({ roomId }), { wrapper: createWrapper() });

      result.current.mutate({ id: 'msg-optimistic-1', type: 'TEXT', content: '임시 메시지' });

      await waitFor(() => {
        const cache = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));

        expect(cache?.pages[0].messages).toHaveLength(2);
        expect(cache?.pages[0].messages[0].content).toBe('기존 메시지');
        expect(cache?.pages[0].messages[1].content).toBe('임시 메시지');
        expect(cache?.pages[0].messages[1].id).toBe('msg-optimistic-1');
        expect(cache?.pages[0].messages[1].status).toBe('SENDING');
      });
    });

    it('전송 실패 시(onError) 해당 메시지의 status를 FAILED로 변경해야 한다', async () => {
      queryClient.setQueryData(messageKeys.list(roomId), createMockCache());
      vi.mocked(sendMessage).mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useSendMessage({ roomId }), { wrapper: createWrapper() });

      result.current.mutate({ id: 'msg-fail-1', type: 'TEXT', content: '실패할 메시지' });

      await waitFor(() => expect(result.current.isError).toBe(true));

      const cache = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));

      expect(cache?.pages[0].messages).toHaveLength(2);
      expect(cache?.pages[0].messages[0].content).toBe('기존 메시지');
      expect(cache?.pages[0].messages[1].content).toBe('실패할 메시지');
      expect(cache?.pages[0].messages[1].id).toBe('msg-fail-1');
      expect(cache?.pages[0].messages[1].status).toBe('FAILED');
    });

    it('IMAGE 타입 전송 시 이미지 업로드 성공 후 메시지 저장이 실패해도 캐시의 content는 업로드된 이미지 URL로 유지되어야 한다', async () => {
      queryClient.setQueryData(messageKeys.list(roomId), createMockCache());
      const mockFile = new File(['image-content'], 'test.png', { type: 'image/png' });
      vi.mocked(uploadMessageImage).mockResolvedValue({
        imageUrl: 'https://example.com/uploaded.png',
        storagePath: '',
      });
      vi.mocked(sendMessage).mockRejectedValue(new Error('DB 저장 실패'));

      const { result } = renderHook(() => useSendMessage({ roomId }), { wrapper: createWrapper() });

      result.current.mutate({ id: 'msg-image-1', type: 'IMAGE', file: mockFile });

      await waitFor(() => expect(result.current.isError).toBe(true));

      const cache = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));
      expect(cache?.pages[0].messages).toHaveLength(2);
      expect(cache?.pages[0].messages[1].id).toBe('msg-image-1');
      expect(cache?.pages[0].messages[1].content).toBe('https://example.com/uploaded.png');
    });

    it('전송 성공 시(onSuccess) 임시 메시지를 서버 데이터로 교체해야 한다', async () => {
      queryClient.setQueryData(messageKeys.list(roomId), createMockCache());

      vi.mocked(sendMessage).mockImplementation(async (params) => createMockMessage(params));

      const { result } = renderHook(() => useSendMessage({ roomId }), { wrapper: createWrapper() });

      result.current.mutate({ id: 'msg-success-1', type: 'TEXT', content: '성공 메시지' });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      const cache = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));

      expect(cache?.pages[0].messages).toHaveLength(2);
      expect(cache?.pages[0].messages[0].content).toBe('기존 메시지');
      expect(cache?.pages[0].messages[1].content).toBe('성공 메시지');
      expect(cache?.pages[0].messages[1].id).toBe('msg-success-1');
      expect(cache?.pages[0].messages[1].status).toBeUndefined();
    });
  });
});
