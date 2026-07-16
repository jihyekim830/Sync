import {
  type MessagesSelectByRoomIdResult,
  MessagesSelectByRoomIdResultSchema,
} from '@/entities/message/model/schema';
import { apiClient } from '@/shared/api/client';

const ENDPOINTS = {
  list: (roomId: string) => `/api/rooms/${roomId}/messages`,
};

export async function getMessages(
  roomId: string,
  cursor?: string,
): Promise<MessagesSelectByRoomIdResult> {
  const params = new URLSearchParams();
  if (cursor) params.set('cursor', cursor);

  const queryString = params.toString();
  const url = queryString ? `${ENDPOINTS.list(roomId)}?${queryString}` : ENDPOINTS.list(roomId);

  const body = await apiClient.get<MessagesSelectByRoomIdResult>(url);

  return MessagesSelectByRoomIdResultSchema.parse(body);
}
