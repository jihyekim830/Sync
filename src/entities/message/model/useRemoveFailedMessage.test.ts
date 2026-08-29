import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type QueryClient } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';

import { messageKeys } from '@/entities/message/api/query-keys';
import {
  type MessagesInfiniteData,
  type MessageWithUserAndStatus,
} from '@/entities/message/model/types';
import useRemoveFailedMessage from '@/entities/message/model/useRemoveFailedMessage';
import { createQueryWrapper, createTestQueryClient } from '@/shared/lib/test-utils';

describe('useRemoveFailedMessage', () => {
  const roomId = 'room-123';
  let queryClient: QueryClient;

  const createMockMessage = (
    overrides: Partial<MessageWithUserAndStatus> = {},
  ): MessageWithUserAndStatus => ({
    id: 'msg-1',
    roomId,
    userId: 'user-a',
    content: '테스트 메시지',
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
    queryClient = createTestQueryClient();
  });

  it('지정된 메시지가 캐시에서 제거되어야 한다', () => {
    const successMessage = createMockMessage({ id: 'msg-success' });
    const failedMessage = createMockMessage({ id: 'msg-failed', status: 'FAILED' });

    queryClient.setQueryData(
      messageKeys.list(roomId),
      createMockCache([successMessage, failedMessage]),
    );

    const { result } = renderHook(() => useRemoveFailedMessage({ roomId }), {
      wrapper: createQueryWrapper(queryClient),
    });

    result.current({
      messageId: failedMessage.id,
      type: failedMessage.type,
      content: failedMessage.content,
    });

    const cachedData = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));
    const messageIds = cachedData?.pages[0].messages.map((message) => message.id);
    expect(messageIds).not.toContain(failedMessage.id);
    expect(messageIds).toContain(successMessage.id);
  });

  it('IMAGE 타입 메시지이면서 blob URL인 경우 URL.revokeObjectURL을 호출해야 한다', () => {
    const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const blobUrl = 'blob:http://localhost:3000/test-blob-id';
    const failedImageMessage = createMockMessage({
      id: 'msg-failed-image',
      type: 'IMAGE',
      content: blobUrl,
      status: 'FAILED',
    });

    queryClient.setQueryData(messageKeys.list(roomId), createMockCache([failedImageMessage]));

    const { result } = renderHook(() => useRemoveFailedMessage({ roomId }), {
      wrapper: createQueryWrapper(queryClient),
    });

    result.current({
      messageId: failedImageMessage.id,
      type: failedImageMessage.type,
      content: failedImageMessage.content,
    });

    expect(revokeObjectURLSpy).toHaveBeenCalledWith(blobUrl);
    revokeObjectURLSpy.mockRestore();
  });
});
