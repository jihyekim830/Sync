import { selectRoomMembersByRoomId } from '@/entities/room-member/api/db-queries';
import {
  type RoomMembersSelectByRoomIdResult,
  RoomMembersSelectByRoomIdResultSchema,
} from '@/entities/room-member/model/schema';
import { AppError, INTERNAL_SERVER_ERROR } from '@/shared/model/error';

import 'server-only';

export async function getRoomMembers(roomId: string): Promise<RoomMembersSelectByRoomIdResult> {
  const { data, error } = await selectRoomMembersByRoomId(roomId);

  if (error) {
    console.error('[Error in Server Room Member Service]:', { roomId, error });
    throw new AppError(INTERNAL_SERVER_ERROR.code, INTERNAL_SERVER_ERROR.message);
  }

  return RoomMembersSelectByRoomIdResultSchema.parse(data);
}
