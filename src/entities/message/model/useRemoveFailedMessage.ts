import { useQueryClient } from '@tanstack/react-query';

import { messageKeys } from '@/entities/message/api/query-keys';
import { type MessageType } from '@/entities/message/model/schema';
import { type MessagesInfiniteData } from '@/entities/message/model/types';

interface UseRemoveFailedMessageParams {
  roomId: string;
  messageId: string;
  type: MessageType;
  content: string;
}

export default function useRemoveFailedMessage({
  roomId,
  messageId,
  type,
  content,
}: UseRemoveFailedMessageParams) {
  const queryClient = useQueryClient();

  return () => {
    if (type === 'IMAGE') {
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
  };
}
