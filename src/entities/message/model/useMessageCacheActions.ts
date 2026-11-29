import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { messageKeys } from '@/entities/message/api/query-keys';
import { type MessageType } from '@/entities/message/model/schema';
import {
  type MessagesInfiniteData,
  type MessageWithUserAndStatus,
} from '@/entities/message/model/types';

interface UseMessageCacheActionsParams {
  roomId: string;
}

interface RemoveMessageParams {
  messageId: string;
  type: MessageType;
  content: string;
}

export default function useMessageCacheActions({ roomId }: UseMessageCacheActionsParams) {
  const queryClient = useQueryClient();

  const addMessage = useCallback(
    (message: MessageWithUserAndStatus) => {
      queryClient.setQueryData<MessagesInfiniteData>(messageKeys.list(roomId), (oldData) => {
        if (!oldData || oldData.pages.length === 0) return oldData;

        const isDuplicateMessage = oldData.pages.some((page) =>
          page.messages.some((cachedMessage) => cachedMessage.id === message.id),
        );
        if (isDuplicateMessage) return oldData;

        const [firstPage, ...restPages] = oldData.pages;
        return {
          ...oldData,
          pages: [
            {
              ...firstPage,
              messages: [...firstPage.messages, message],
            },
            ...restPages,
          ],
        };
      });
    },
    [queryClient, roomId],
  );

  const removeMessage = useCallback(
    ({ messageId, type, content }: RemoveMessageParams) => {
      if (type === 'IMAGE' && content.startsWith('blob:')) {
        URL.revokeObjectURL(content);
      }

      queryClient.setQueryData<MessagesInfiniteData>(messageKeys.list(roomId), (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            messages: page.messages.filter((message) => message.id !== messageId),
          })),
        };
      });
    },
    [queryClient, roomId],
  );

  return { addMessage, removeMessage };
}
