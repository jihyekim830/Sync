import {
  type RawRoomSelectByIdResult,
  type RoomSelectByIdResult,
  RoomSelectByIdResultSchema,
} from '@/entities/room/model/schema';
import { apiClient } from '@/shared/api/client';

const ENDPOINTS = {
  detail: (roomId: string) => `/api/rooms/${roomId}`,
};

export async function getRoom(roomId: string): Promise<RoomSelectByIdResult> {
  const body = await apiClient.get<RawRoomSelectByIdResult>(ENDPOINTS.detail(roomId));
  return RoomSelectByIdResultSchema.parse(body);
}
