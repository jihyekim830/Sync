import { useMutation, type UseMutationOptions, useQueryClient } from '@tanstack/react-query';

import { getMessageChannel } from '@/entities/message/api/channel';
import { messageKeys } from '@/entities/message/api/query-keys';
import { sendMessage, uploadMessageImage } from '@/entities/message/api/service.client';
import { toRawMessageWithUser } from '@/entities/message/model/mapper';
import { type MessageWithUser } from '@/entities/message/model/schema';
import {
  type MessagesInfiniteData,
  type MessagesPageData,
  type MessageWithUserAndStatus,
} from '@/entities/message/model/types';
import { type User } from '@/entities/user/model/schema';
import { type AppError } from '@/shared/model/error';

interface SendMessageContext {
  previousData?: MessagesInfiniteData;
  id: string;
  previewUrl?: string;
}

type SendMessageVariables =
  | { id: string; type: 'TEXT'; content: string }
  | { id: string; type: 'IMAGE'; file: File };

type SendMessageMutationOptions = Omit<
  UseMutationOptions<MessageWithUser, AppError, SendMessageVariables, SendMessageContext>,
  'mutationFn' | 'onMutate' | 'onError' | 'onSuccess'
>;

interface UseSendMessageParams {
  roomId: string;
  currentUser?: User | null;
  options?: SendMessageMutationOptions;
}

export default function useSendMessage({ roomId, currentUser, options }: UseSendMessageParams) {
  const queryClient = useQueryClient();

  return useMutation<MessageWithUser, AppError, SendMessageVariables, SendMessageContext>({
    mutationFn: async (variables) => {
      if (variables.type === 'TEXT') {
        return sendMessage({ id: variables.id, roomId, type: 'TEXT', content: variables.content });
      }

      const { imageUrl } = await uploadMessageImage(roomId, variables.file);

      queryClient.setQueryData<MessagesInfiniteData>(messageKeys.list(roomId), (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            messages: page.messages.map((message) =>
              message.id === variables.id ? { ...message, content: imageUrl } : message,
            ),
          })),
        };
      });

      return sendMessage({ id: variables.id, roomId, type: 'IMAGE', content: imageUrl });
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: messageKeys.list(roomId) });

      const id = variables.id;
      const previousData = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));
      const previewUrl =
        variables.type === 'IMAGE' ? URL.createObjectURL(variables.file) : undefined;

      const optimisticMessage: MessageWithUserAndStatus = {
        id,
        roomId,
        userId: currentUser?.id ?? null,
        type: variables.type,
        content: variables.type === 'TEXT' ? variables.content : (previewUrl ?? ''),
        createdAt: new Date(),
        user: currentUser
          ? {
              id: currentUser.id,
              nickname: currentUser.nickname,
              profileImg: currentUser.profileImg,
            }
          : null,
        status: 'SENDING',
      };

      queryClient.setQueryData<MessagesInfiniteData>(messageKeys.list(roomId), (oldData) => {
        if (!oldData || oldData.pages.length === 0) {
          return {
            pages: [
              {
                messages: [optimisticMessage],
                nextCursor: null,
                hasMore: false,
              },
            ],
            pageParams: [undefined],
          };
        }

        const [firstPage, ...restPages] = oldData.pages;
        const updatedFirstPage: MessagesPageData = {
          ...firstPage,
          messages: [...firstPage.messages, optimisticMessage],
        };

        return {
          ...oldData,
          pages: [updatedFirstPage, ...restPages],
        };
      });

      return { previousData, id, previewUrl };
    },
    onError: (_error, _variables, context) => {
      if (!context) return;

      queryClient.setQueryData<MessagesInfiniteData>(messageKeys.list(roomId), (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            messages: page.messages.map((message) =>
              message.id === context.id ? { ...message, status: 'FAILED' } : message,
            ),
          })),
        };
      });
    },
    onSuccess: (data, _variables, context) => {
      if (!context) return;

      if (context.previewUrl) {
        URL.revokeObjectURL(context.previewUrl);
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
            messages: page.messages.map((message) => (message.id === context.id ? data : message)),
          })),
        };
      });
    },
    ...options,
  });
}
