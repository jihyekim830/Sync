import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type QueryClient } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import { messageKeys } from '@/entities/message/api/query-keys';
import { sendMessage, uploadMessageImage } from '@/entities/message/api/service.client';
import useSendMessage from '@/entities/message/api/useSendMessage';
import { toRawMessageWithUser } from '@/entities/message/model/mapper';
import {
  createMockMessage,
  createMockMessagesInfiniteData,
  MOCK_MESSAGE_ROOM_ID,
} from '@/entities/message/model/mock';
import { type MessagesInfiniteData } from '@/entities/message/model/types';
import { createQueryWrapper, createTestQueryClient } from '@/shared/lib/test-utils';

const { mockRealtimeChannel } = vi.hoisted(() => ({
  mockRealtimeChannel: {
    send: vi.fn(),
  },
}));

vi.mock('@/entities/message/api/service.client', () => ({
  sendMessage: vi.fn(),
  uploadMessageImage: vi.fn(),
}));

vi.mock('@/shared/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(() => ({
    channel: vi.fn(() => mockRealtimeChannel),
  })),
}));

describe('useSendMessage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('TEXT 타입 전송 시 sendMessage API를 호출해야 한다', async () => {
    const { result } = renderHook(() => useSendMessage({ roomId: MOCK_MESSAGE_ROOM_ID }), {
      wrapper: createQueryWrapper(queryClient),
    });

    result.current.mutate({ id: 'msg-text-1', type: 'TEXT', content: 'hello' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'msg-text-1',
        type: 'TEXT',
        content: 'hello',
        roomId: MOCK_MESSAGE_ROOM_ID,
      }),
    );
  });

  it('IMAGE 타입 전송 시 이미지를 업로드한 뒤 반환된 URL을 content로 메시지를 전송해야 한다', async () => {
    const mockFile = new File(['image-content'], 'test.png', { type: 'image/png' });
    const mockUploadResult = { imageUrl: 'https://example.com/test.png', storagePath: '' };

    vi.mocked(uploadMessageImage).mockResolvedValue(mockUploadResult);

    const { result } = renderHook(() => useSendMessage({ roomId: MOCK_MESSAGE_ROOM_ID }), {
      wrapper: createQueryWrapper(queryClient),
    });

    result.current.mutate({ id: 'msg-image-1', type: 'IMAGE', file: mockFile });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(uploadMessageImage).toHaveBeenCalledWith(MOCK_MESSAGE_ROOM_ID, mockFile);
    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'msg-image-1',
        type: 'IMAGE',
        content: 'https://example.com/test.png',
        roomId: MOCK_MESSAGE_ROOM_ID,
      }),
    );
  });

  describe('낙관적 업데이트 (Optimistic Update)', () => {
    it('전송 시작 시(onMutate) 캐시에 임시 메시지를 SENDING 상태로 즉시 추가해야 한다', async () => {
      const existingMessage = createMockMessage();
      const optimisticPayload = {
        id: 'msg-optimistic-1',
        type: 'TEXT' as const,
        content: '임시 메시지',
      };

      queryClient.setQueryData(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        createMockMessagesInfiniteData([existingMessage]),
      );

      vi.mocked(sendMessage).mockReturnValue(new Promise(() => {}));

      const { result } = renderHook(() => useSendMessage({ roomId: MOCK_MESSAGE_ROOM_ID }), {
        wrapper: createQueryWrapper(queryClient),
      });

      result.current.mutate(optimisticPayload);

      await waitFor(() => {
        const cache = queryClient.getQueryData<MessagesInfiniteData>(
          messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        );

        expect(cache?.pages[0].messages).toHaveLength(2);
        expect(cache?.pages[0].messages[0]).toEqual(existingMessage);
        expect(cache?.pages[0].messages[1]).toEqual(
          expect.objectContaining({
            id: optimisticPayload.id,
            content: optimisticPayload.content,
            status: 'SENDING',
          }),
        );
      });
    });

    it('전송 실패 시(onError) 해당 메시지의 status를 FAILED로 변경해야 한다', async () => {
      const existingMessage = createMockMessage();
      const failedPayload = {
        id: 'msg-fail-1',
        type: 'TEXT' as const,
        content: '실패할 메시지',
      };

      queryClient.setQueryData(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        createMockMessagesInfiniteData([existingMessage]),
      );
      vi.mocked(sendMessage).mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useSendMessage({ roomId: MOCK_MESSAGE_ROOM_ID }), {
        wrapper: createQueryWrapper(queryClient),
      });

      result.current.mutate(failedPayload);

      await waitFor(() => expect(result.current.isError).toBe(true));

      const cache = queryClient.getQueryData<MessagesInfiniteData>(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
      );

      expect(cache?.pages[0].messages).toHaveLength(2);
      expect(cache?.pages[0].messages[0]).toEqual(existingMessage);
      expect(cache?.pages[0].messages[1]).toEqual(
        expect.objectContaining({
          id: failedPayload.id,
          content: failedPayload.content,
          status: 'FAILED',
        }),
      );
    });

    it('IMAGE 타입 전송 시 이미지 업로드 성공 후 메시지 저장이 실패해도 캐시의 content는 업로드된 이미지 URL로 유지되어야 한다', async () => {
      const existingMessage = createMockMessage();
      const mockFile = new File(['image-content'], 'test.png', { type: 'image/png' });
      const uploadedImageUrl = 'https://example.com/uploaded.png';
      const imagePayload = { id: 'msg-image-1', type: 'IMAGE' as const, file: mockFile };

      queryClient.setQueryData(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        createMockMessagesInfiniteData([existingMessage]),
      );
      vi.mocked(uploadMessageImage).mockResolvedValue({
        imageUrl: uploadedImageUrl,
        storagePath: '',
      });
      vi.mocked(sendMessage).mockRejectedValue(new Error('DB 저장 실패'));

      const { result } = renderHook(() => useSendMessage({ roomId: MOCK_MESSAGE_ROOM_ID }), {
        wrapper: createQueryWrapper(queryClient),
      });

      result.current.mutate(imagePayload);

      await waitFor(() => expect(result.current.isError).toBe(true));

      const cache = queryClient.getQueryData<MessagesInfiniteData>(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
      );
      expect(cache?.pages[0].messages).toHaveLength(2);
      expect(cache?.pages[0].messages[0]).toEqual(existingMessage);
      expect(cache?.pages[0].messages[1]).toEqual(
        expect.objectContaining({
          id: imagePayload.id,
          content: uploadedImageUrl,
          status: 'FAILED',
        }),
      );
    });

    it('전송 성공 시(onSuccess) 임시 메시지를 전송 완료된 메시지 데이터로 교체해야 한다', async () => {
      const existingMessage = createMockMessage();
      const sendPayload = {
        id: 'msg-success-1',
        type: 'TEXT' as const,
        content: '성공 메시지',
      };
      const successMessage = createMockMessage(sendPayload);

      queryClient.setQueryData(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        createMockMessagesInfiniteData([existingMessage]),
      );

      vi.mocked(sendMessage).mockResolvedValue(successMessage);

      const { result } = renderHook(() => useSendMessage({ roomId: MOCK_MESSAGE_ROOM_ID }), {
        wrapper: createQueryWrapper(queryClient),
      });

      result.current.mutate(sendPayload);

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      const cache = queryClient.getQueryData<MessagesInfiniteData>(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
      );

      expect(cache?.pages[0].messages).toHaveLength(2);
      expect(cache?.pages[0].messages[0]).toEqual(existingMessage);
      expect(cache?.pages[0].messages[1]).toEqual(successMessage);
    });

    it('메시지 전송 성공 시(onSuccess) 새 메시지를 브로드캐스트해야 한다', async () => {
      const successMessage = createMockMessage({
        id: 'msg-broadcast-1',
        content: '브로드캐스트할 메시지',
      });
      vi.mocked(sendMessage).mockResolvedValue(successMessage);

      const { result } = renderHook(() => useSendMessage({ roomId: MOCK_MESSAGE_ROOM_ID }), {
        wrapper: createQueryWrapper(queryClient),
      });

      result.current.mutate({
        id: successMessage.id,
        type: 'TEXT',
        content: successMessage.content,
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockRealtimeChannel.send).toHaveBeenCalledWith({
        type: 'broadcast',
        event: 'INSERT',
        payload: toRawMessageWithUser(successMessage),
      });
    });
  });
});
