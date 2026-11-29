'use server';

import { after } from 'next/server';

import { deleteRoomMessageImages } from '@/entities/message/api/storage.server';
import { selectRoomById } from '@/entities/room/api/db-queries';
import { deleteRoomMemberByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { RoomMemberRoomIdSchema } from '@/entities/room-member/model/schema';
import { getAuthenticatedUser } from '@/shared/api/auth';
import { type ActionState } from '@/shared/model/action';
import { INTERNAL_SERVER_ERROR, ROOM_ID_INVALID_ERROR } from '@/shared/model/error';

export default async function leaveRoomAction(roomId: string): Promise<ActionState<null>> {
  const parsedRoomId = RoomMemberRoomIdSchema.safeParse(roomId);
  if (!parsedRoomId.success) {
    return {
      status: 'error',
      data: null,
      error: ROOM_ID_INVALID_ERROR,
    };
  }

  const { user, error: authError } = await getAuthenticatedUser();
  if (authError) {
    return {
      status: 'error',
      data: null,
      error: authError,
    };
  }

  const { error: dbError } = await deleteRoomMemberByRoomIdAndUserId({
    room_id: parsedRoomId.data,
    user_id: user.id,
  });

  if (dbError) {
    console.error('[DB Error in leaving room]:', {
      roomId,
      userId: user.id,
      error: dbError,
    });
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  const { data: room, error: selectRoomError } = await selectRoomById(parsedRoomId.data);
  if (selectRoomError) {
    console.error('[DB Error in fetching room after leaving]:', {
      roomId,
      userId: user.id,
      error: selectRoomError,
    });
  } else if (room === null) {
    after(async () => {
      await deleteRoomMessageImages(parsedRoomId.data);
    });
  }

  return {
    status: 'success',
    data: null,
    error: null,
  };
}
