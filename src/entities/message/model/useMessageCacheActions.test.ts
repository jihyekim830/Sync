import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type QueryClient } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';

import { messageKeys } from '@/entities/message/api/query-keys';
import {
  createMockMessage,
  createMockMessagesInfiniteData,
  MOCK_MESSAGE_ROOM_ID,
} from '@/entities/message/model/mock';
import { type MessagesInfiniteData } from '@/entities/message/model/types';
import useMessageCacheActions from '@/entities/message/model/useMessageCacheActions';
import { createQueryWrapper, createTestQueryClient } from '@/shared/lib/test-utils';

describe('useMessageCacheActions', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = createTestQueryClient();
  });

  describe('addMessage', () => {
    it('캐시에 메시지를 추가한다', () => {
      const existingMessage = createMockMessage();
      const newMessage = createMockMessage({
        id: 'message-2',
        content: '새 메시지',
        createdAt: new Date('2026-08-29T00:01:00.000Z'),
      });
      queryClient.setQueryData(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        createMockMessagesInfiniteData([existingMessage]),
      );

      const { result } = renderHook(
        () => useMessageCacheActions({ roomId: MOCK_MESSAGE_ROOM_ID }),
        {
          wrapper: createQueryWrapper(queryClient),
        },
      );

      result.current.addMessage(newMessage);

      const cachedMessages = queryClient.getQueryData<MessagesInfiniteData>(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
      )?.pages[0].messages;
      expect(cachedMessages).toEqual([existingMessage, newMessage]);
    });

    it('동일한 ID를 가진 메시지가 존재하면 기존 데이터를 유지한다', () => {
      const existingMessage = createMockMessage({
        id: 'message-1',
        content: '기존 내용',
      });
      const duplicateMessage = createMockMessage({
        id: existingMessage.id,
        content: '덮어쓰면 안 되는 내용',
      });
      queryClient.setQueryData(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        createMockMessagesInfiniteData([existingMessage]),
      );

      const { result } = renderHook(
        () => useMessageCacheActions({ roomId: MOCK_MESSAGE_ROOM_ID }),
        {
          wrapper: createQueryWrapper(queryClient),
        },
      );

      result.current.addMessage(duplicateMessage);

      const cachedMessages = queryClient.getQueryData<MessagesInfiniteData>(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
      )?.pages[0].messages;
      expect(cachedMessages).toEqual([existingMessage]);
    });
  });

  describe('removeMessage', () => {
    it('캐시에서 메시지를 제거한다', () => {
      const remainingMessage = createMockMessage({ id: 'message-remaining' });
      const targetMessage = createMockMessage({ id: 'message-target' });
      queryClient.setQueryData(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        createMockMessagesInfiniteData([remainingMessage, targetMessage]),
      );

      const { result } = renderHook(
        () => useMessageCacheActions({ roomId: MOCK_MESSAGE_ROOM_ID }),
        {
          wrapper: createQueryWrapper(queryClient),
        },
      );

      result.current.removeMessage({
        messageId: targetMessage.id,
        type: targetMessage.type,
        content: targetMessage.content,
      });

      const cachedMessages = queryClient.getQueryData<MessagesInfiniteData>(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
      )?.pages[0].messages;
      expect(cachedMessages).toEqual([remainingMessage]);
    });

    it('이미지 타입이고 콘텐츠가 blob URL이면 blob URL을 정리한다', () => {
      const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
      const blobUrl = 'blob:http://localhost/message-preview';
      const imageMessage = createMockMessage({
        id: 'message-image',
        type: 'IMAGE',
        content: blobUrl,
      });
      queryClient.setQueryData(
        messageKeys.list(MOCK_MESSAGE_ROOM_ID),
        createMockMessagesInfiniteData([imageMessage]),
      );

      const { result } = renderHook(
        () => useMessageCacheActions({ roomId: MOCK_MESSAGE_ROOM_ID }),
        {
          wrapper: createQueryWrapper(queryClient),
        },
      );

      result.current.removeMessage({
        messageId: imageMessage.id,
        type: imageMessage.type,
        content: imageMessage.content,
      });

      expect(revokeObjectURLSpy).toHaveBeenCalledWith(blobUrl);
      revokeObjectURLSpy.mockRestore();
    });
  });
});
