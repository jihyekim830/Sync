import { useMutation, type UseMutationOptions, useQueryClient } from '@tanstack/react-query';

import { messageKeys } from '@/entities/message/api/query-keys';
import { sendMessage, uploadMessageImage } from '@/entities/message/api/service.client';
import { type MessageWithUser } from '@/entities/message/model/schema';
import {
  type MessagesInfiniteData,
  type MessagesPageData,
  type MessageWithUserAndStatus,
} from '@/entities/message/model/types';
import { type AppError } from '@/shared/model/error';

interface SendMessageContext {
  previousData?: MessagesInfiniteData;
  id: string;
  previewUrl?: string;
}

type SendMessageVariables = { type: 'TEXT'; content: string } | { type: 'IMAGE'; file: File };

type SendMessageMutationOptions = Omit<
  UseMutationOptions<MessageWithUser, AppError, SendMessageVariables, SendMessageContext>,
  'mutationFn' | 'onMutate' | 'onError' | 'onSuccess'
>;

interface UseSendMessageParams {
  roomId: string;
  options?: SendMessageMutationOptions;
}

export default function useSendMessage({ roomId, options }: UseSendMessageParams) {
  const queryClient = useQueryClient();

  return useMutation<MessageWithUser, AppError, SendMessageVariables, SendMessageContext>({
    mutationFn: (params) => sendMessageByType(roomId, params),
    onMutate: async (params) => {
      await queryClient.cancelQueries({ queryKey: messageKeys.list(roomId) });

      const id = crypto.randomUUID();
      const previousData = queryClient.getQueryData<MessagesInfiniteData>(messageKeys.list(roomId));
      const previewUrl = params.type === 'IMAGE' ? URL.createObjectURL(params.file) : undefined;
      const optimisticMessage: MessageWithUserAndStatus = {
        id,
        roomId,
        // TODO: auth 기능 구현 이후 현재 세션의 유저 id로 변경
        userId: null,
        type: params.type,
        content: params.type === 'TEXT' ? params.content : (previewUrl ?? ''),
        createdAt: new Date(),
        // TODO: auth 기능 구현 이후 현재 세션의 유저 정보로 변경
        user: null,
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

function sendMessageByType(roomId: string, params: SendMessageVariables) {
  const id = crypto.randomUUID();

  if (params.type === 'TEXT') return sendTextMessage(roomId, id, params.content);
  return sendImageMessage(roomId, id, params.file);
}

function sendTextMessage(roomId: string, id: string, content: string) {
  return sendMessage({ id, roomId, type: 'TEXT', content });
}

async function sendImageMessage(roomId: string, id: string, file: File) {
  const { imageUrl } = await uploadMessageImage(roomId, file);
  return sendMessage({ id, roomId, type: 'IMAGE', content: imageUrl });
}
