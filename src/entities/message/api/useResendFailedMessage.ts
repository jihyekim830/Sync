import { useMutation, type UseMutationOptions, useQueryClient } from '@tanstack/react-query';

import { getMessageChannel } from '@/entities/message/api/channel';
import { messageKeys } from '@/entities/message/api/query-keys';
import { sendMessage, uploadMessageImage } from '@/entities/message/api/service.client';
import { toRawMessageWithUser } from '@/entities/message/model/mapper';
import { type MessageType, type MessageWithUser } from '@/entities/message/model/schema';
import { type MessagesInfiniteData } from '@/entities/message/model/types';
import { type AppError } from '@/shared/model/error';

interface ResendFailedMessageVariables {
  messageId: string;
  type: MessageType;
  content: string;
}

type ResendFailedMessageMutationOptions = Omit<
  UseMutationOptions<MessageWithUser, AppError, ResendFailedMessageVariables>,
  'mutationFn' | 'onMutate' | 'onError' | 'onSuccess'
>;

interface UseResendFailedMessageParams {
  roomId: string;
  options?: ResendFailedMessageMutationOptions;
}

export default function useResendFailedMessage({ roomId, options }: UseResendFailedMessageParams) {
  const queryClient = useQueryClient();

  return useMutation<MessageWithUser, AppError, ResendFailedMessageVariables>({
    mutationFn: async ({ messageId, type, content }) => {
      if (type === 'TEXT') {
        return sendMessage({ id: messageId, roomId, type: 'TEXT', content });
      }

      let imageUrl = content;
      if (content.startsWith('blob:')) {
        const response = await fetch(content);
        const blob = await response.blob();
        const file = new File([blob], 'resend-image.webp', { type: blob.type || 'image/webp' });
        const uploadResult = await uploadMessageImage(roomId, file);
        imageUrl = uploadResult.imageUrl;
      }

      return sendMessage({ id: messageId, roomId, type: 'IMAGE', content: imageUrl });
    },
    onMutate: async ({ messageId }) => {
      await queryClient.cancelQueries({ queryKey: messageKeys.list(roomId) });

      queryClient.setQueryData<MessagesInfiniteData>(messageKeys.list(roomId), (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            messages: page.messages.map((message) =>
              message.id === messageId ? { ...message, status: 'SENDING' } : message,
            ),
          })),
        };
      });
    },
    onError: (_error, { messageId }) => {
      queryClient.setQueryData<MessagesInfiniteData>(messageKeys.list(roomId), (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            messages: page.messages.map((message) =>
              message.id === messageId ? { ...message, status: 'FAILED' } : message,
            ),
          })),
        };
      });
    },
    onSuccess: (data, { messageId, type, content }) => {
      if (type === 'IMAGE' && content.startsWith('blob:')) {
        URL.revokeObjectURL(content);
      }

      if (data) {
        getMessageChannel(roomId).send({
          type: 'broadcast',
          event: 'INSERT',
          payload: toRawMessageWithUser(data),
        });
      }

      queryClient.setQueryData<MessagesInfiniteData>(messageKeys.list(roomId), (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            messages: page.messages.map((message) => (message.id === messageId ? data : message)),
          })),
        };
      });
    },
    ...options,
  });
}
