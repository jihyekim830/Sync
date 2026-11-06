import {
  type RawRoomMembersSelectByRoomIdResult,
  type RoomMembersSelectByRoomIdResult,
  RoomMembersSelectByRoomIdResultSchema,
} from '@/entities/room-member/model/schema';
import { apiClient } from '@/shared/api/client';

const ENDPOINTS = {
  list: (roomId: string) => `/api/rooms/${roomId}/members`,
};

export async function getRoomMembers(roomId: string): Promise<RoomMembersSelectByRoomIdResult> {
  const body = await apiClient.get<RawRoomMembersSelectByRoomIdResult>(ENDPOINTS.list(roomId));
  return RoomMembersSelectByRoomIdResultSchema.parse(body);
}
