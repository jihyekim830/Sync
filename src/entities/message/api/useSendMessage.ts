import { useMutation, type UseMutationOptions } from '@tanstack/react-query';

import { sendMessage, uploadMessageImage } from '@/entities/message/api/service.client';
import { type MessageWithUser } from '@/entities/message/model/schema';
import { type AppError } from '@/shared/model/error';

type SendMessageVariables = { type: 'TEXT'; content: string } | { type: 'IMAGE'; file: File };

type SendMessageMutationOptions = Omit<
  UseMutationOptions<MessageWithUser, AppError, SendMessageVariables>,
  'mutationFn'
>;

interface UseSendMessageParams {
  roomId: string;
  options?: SendMessageMutationOptions;
}

export default function useSendMessage({ roomId, options }: UseSendMessageParams) {
  return useMutation<MessageWithUser, AppError, SendMessageVariables>({
    mutationFn: (params) => sendMessageByType(roomId, params),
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
