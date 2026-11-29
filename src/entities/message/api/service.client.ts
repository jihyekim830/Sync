import {
  type MessagesSelectByRoomIdResult,
  MessagesSelectByRoomIdResultSchema,
  type MessageWithUser,
  MessageWithUserSchema,
  type RawMessagesSelectByRoomIdResult,
  type RawMessageWithUser,
  type RawUploadMessageImageResult,
  type SendMessageParams,
  type UploadMessageImageResult,
  UploadMessageImageResultSchema,
} from '@/entities/message/model/schema';
import { apiClient, uploadFile } from '@/shared/api/client';

const ENDPOINTS = {
  list: (roomId: string) => `/api/rooms/${roomId}/messages`,
  images: (roomId: string) => `/api/rooms/${roomId}/images`,
};

export async function getMessages(
  roomId: string,
  cursor?: string,
): Promise<MessagesSelectByRoomIdResult> {
  const params = new URLSearchParams();
  if (cursor) params.set('cursor', cursor);

  const queryString = params.toString();
  const url = queryString ? `${ENDPOINTS.list(roomId)}?${queryString}` : ENDPOINTS.list(roomId);

  const body = await apiClient.get<RawMessagesSelectByRoomIdResult>(url);

  return MessagesSelectByRoomIdResultSchema.parse(body);
}

export async function uploadMessageImage(
  roomId: string,
  file: File,
): Promise<UploadMessageImageResult> {
  const response = await uploadFile<RawUploadMessageImageResult>(
    ENDPOINTS.images(roomId),
    file,
    'image',
  );
  return UploadMessageImageResultSchema.parse(response);
}

export async function sendMessage(params: SendMessageParams): Promise<MessageWithUser> {
  const { roomId, ...body } = params;
  const url = ENDPOINTS.list(roomId);
  const response = await apiClient.post<RawMessageWithUser>(url, body);

  return MessageWithUserSchema.parse(response);
}
