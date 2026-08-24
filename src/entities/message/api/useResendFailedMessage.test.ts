import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import { messageKeys } from '@/entities/message/api/query-keys';
import { sendMessage, uploadMessageImage } from '@/entities/message/api/service.client';
import useResendFailedMessage from '@/entities/message/api/useResendFailedMessage';
import {
  type MessagesInfiniteData,
  type MessageWithUserAndStatus,
} from '@/entities/message/model/types';

vi.mock('@/entities/message/api/service.client', () => ({
  sendMessage: vi.fn(),
  uploadMessageImage: vi.fn(),
}));

describe('useResendFailedMessage', () => {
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
    id: 'msg-failed-1',
    roomId,
    userId: 'user-a',
    content: '메시지 내용',
    type: 'TEXT',
    createdAt: new Date(),
    user: {
      id: 'user-a',
      nickname: '테스트유저',
      profileImg: null,
    },
    ...overrides,
  });

  const createMockCache = (messages: MessageWithUserAndStatus[]): MessagesInfiniteData => ({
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

  describe('텍스트 메시지 재전송', () => {
    it('재전송 시작 시(onMutate) 캐시 메시지의 status를 SENDING으로 즉시 변경해야 한다', async () => {
      const failedMessage = createMockMessage({ id: 'msg-failed-text', status: 'FAILED' });

      queryClient.setQueryData(messageKeys.list(roomId), createMockCache([failedMessage]));
      vi.mocked(sendMessage).mockReturnValue(new Promise(() => {}));

      const { result } = renderHook(() => useResendFailedMessage({ roomId }), {
        wrapper: createWrapper(),
      });

      result.current.mutate({
        messageId: failedMessage.id,
        type: failedMessage.type,
        content: failedMessage.content,
      });

      await waitFor(() => {
        const cache = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));
        expect(cache?.pages[0].messages[0].status).toBe('SENDING');
      });
    });

    it('재전송 성공 시(onSuccess) 캐시 메시지를 서버 응답 데이터로 교체해야 한다', async () => {
      const failedMessage = createMockMessage({
        id: 'msg-failed-text',
        type: 'TEXT',
        content: '재전송 내용',
        status: 'FAILED',
      });
      const serverMessage = createMockMessage({
        id: failedMessage.id,
        type: failedMessage.type,
        content: failedMessage.content,
      });

      queryClient.setQueryData(messageKeys.list(roomId), createMockCache([failedMessage]));
      vi.mocked(sendMessage).mockResolvedValue(serverMessage);

      const { result } = renderHook(() => useResendFailedMessage({ roomId }), {
        wrapper: createWrapper(),
      });

      result.current.mutate({
        messageId: failedMessage.id,
        type: failedMessage.type,
        content: failedMessage.content,
      });

      await waitFor(() => {
        expect(sendMessage).toHaveBeenCalledWith({
          id: failedMessage.id,
          roomId,
          type: 'TEXT',
          content: failedMessage.content,
        });
      });

      await waitFor(() => {
        const cache = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));
        expect(cache?.pages[0].messages[0]).toEqual(serverMessage);
      });
    });

    it('재전송 실패 시(onError) 캐시 메시지의 status를 FAILED로 다시 변경해야 한다', async () => {
      const failedMessage = createMockMessage({ id: 'msg-failed-text', status: 'FAILED' });

      queryClient.setQueryData(messageKeys.list(roomId), createMockCache([failedMessage]));
      vi.mocked(sendMessage).mockRejectedValue(new Error('재전송 실패'));

      const { result } = renderHook(() => useResendFailedMessage({ roomId }), {
        wrapper: createWrapper(),
      });

      result.current.mutate({
        messageId: failedMessage.id,
        type: failedMessage.type,
        content: failedMessage.content,
      });

      await waitFor(() => {
        const cache = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));
        expect(cache?.pages[0].messages[0].status).toBe('FAILED');
      });
    });
  });

  describe('이미지 메시지 재전송', () => {
    it('blob URL인 경우 이미지를 업로드하고 메시지를 전송한 뒤 URL.revokeObjectURL을 호출해야 한다', async () => {
      const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
      const blobUrl = 'blob:http://localhost:3000/retry-blob-id';
      const failedImageMessage = createMockMessage({
        id: 'msg-failed-image',
        type: 'IMAGE',
        content: blobUrl,
        status: 'FAILED',
      });

      const serverMessage = createMockMessage({
        id: failedImageMessage.id,
        type: 'IMAGE',
        content: 'https://example.com/uploaded-image.png',
      });

      queryClient.setQueryData(messageKeys.list(roomId), createMockCache([failedImageMessage]));

      const mockBlob = new Blob(['image-binary'], { type: 'image/webp' });
      vi.spyOn(global, 'fetch').mockResolvedValue({
        blob: vi.fn().mockResolvedValue(mockBlob),
      } as unknown as Response);

      vi.mocked(uploadMessageImage).mockResolvedValue({
        imageUrl: 'https://example.com/uploaded-image.png',
        storagePath: 'rooms/room-123/resend-image.webp',
      });
      vi.mocked(sendMessage).mockResolvedValue(serverMessage);

      const { result } = renderHook(() => useResendFailedMessage({ roomId }), {
        wrapper: createWrapper(),
      });

      result.current.mutate({
        messageId: failedImageMessage.id,
        type: failedImageMessage.type,
        content: failedImageMessage.content,
      });

      await waitFor(() => {
        expect(uploadMessageImage).toHaveBeenCalledTimes(1);
        expect(sendMessage).toHaveBeenCalledWith({
          id: failedImageMessage.id,
          roomId,
          type: 'IMAGE',
          content: 'https://example.com/uploaded-image.png',
        });
      });

      await waitFor(() => {
        expect(revokeObjectURLSpy).toHaveBeenCalledWith(blobUrl);
      });

      revokeObjectURLSpy.mockRestore();
    });

    it('이미 원격 스토리지 URL인 경우 업로드를 건너뛰고 바로 메시지 전송을 호출해야 한다', async () => {
      const remoteUrl = 'https://example.com/already-uploaded-image.png';
      const failedImageMessage = createMockMessage({
        id: 'msg-failed-image',
        type: 'IMAGE',
        content: remoteUrl,
        status: 'FAILED',
      });

      const serverMessage = createMockMessage({
        id: failedImageMessage.id,
        type: 'IMAGE',
        content: remoteUrl,
      });

      queryClient.setQueryData(messageKeys.list(roomId), createMockCache([failedImageMessage]));
      vi.mocked(sendMessage).mockResolvedValue(serverMessage);

      const { result } = renderHook(() => useResendFailedMessage({ roomId }), {
        wrapper: createWrapper(),
      });

      result.current.mutate({
        messageId: failedImageMessage.id,
        type: failedImageMessage.type,
        content: failedImageMessage.content,
      });

      await waitFor(() => {
        expect(uploadMessageImage).not.toHaveBeenCalled();
        expect(sendMessage).toHaveBeenCalledWith({
          id: failedImageMessage.id,
          roomId,
          type: 'IMAGE',
          content: remoteUrl,
        });
      });
    });

    it('이미지 업로드 실패 시 캐시 메시지의 상태가 FAILED로 다시 변경되어야 한다', async () => {
      const blobUrl = 'blob:http://localhost:3000/retry-blob-id';
      const failedImageMessage = createMockMessage({
        id: 'msg-failed-image',
        type: 'IMAGE',
        content: blobUrl,
        status: 'FAILED',
      });

      queryClient.setQueryData(messageKeys.list(roomId), createMockCache([failedImageMessage]));

      const mockBlob = new Blob(['image-binary'], { type: 'image/webp' });
      vi.spyOn(global, 'fetch').mockResolvedValue({
        blob: vi.fn().mockResolvedValue(mockBlob),
      } as unknown as Response);

      vi.mocked(uploadMessageImage).mockRejectedValue(new Error('업로드 실패'));

      const { result } = renderHook(() => useResendFailedMessage({ roomId }), {
        wrapper: createWrapper(),
      });

      result.current.mutate({
        messageId: failedImageMessage.id,
        type: failedImageMessage.type,
        content: failedImageMessage.content,
      });

      await waitFor(() => {
        const cache = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));
        expect(cache?.pages[0].messages[0].status).toBe('FAILED');
      });
    });
  });
});
