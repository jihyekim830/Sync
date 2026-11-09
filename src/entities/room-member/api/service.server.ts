import {
  selectRoomMemberExistsByRoomIdAndUserId,
  selectRoomMembersByRoomId,
} from '@/entities/room-member/api/db-queries';
import {
  RoomMemberRoomIdSchema,
  type RoomMembersSelectByRoomIdResult,
  RoomMembersSelectByRoomIdResultSchema,
} from '@/entities/room-member/model/schema';
import { type RoomMemberVerifyResult } from '@/entities/room-member/model/types';
import { getAuthenticatedUser } from '@/shared/api/auth';
import {
  AppError,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

import 'server-only';

export async function verifyRoomMember(roomId: string): Promise<RoomMemberVerifyResult> {
  const parsedRoomId = RoomMemberRoomIdSchema.safeParse(roomId);
  if (!parsedRoomId.success) {
    return {
      verified: false,
      redirectUrl: '/dashboard',
      error: ROOM_ID_INVALID_ERROR,
    };
  }

  const { user, error: authError } = await getAuthenticatedUser();
  if (authError) {
    const redirectUrl = authError.code === ERROR_CODES.AUTH.UNAUTHORIZED ? '/login' : '/dashboard';

    return {
      verified: false,
      redirectUrl,
      error: authError,
    };
  }

  const { data: isMember, error: isMemberError } = await selectRoomMemberExistsByRoomIdAndUserId({
    room_id: parsedRoomId.data,
    user_id: user.id,
  });

  if (isMemberError) {
    return {
      verified: false,
      redirectUrl: '/dashboard',
      error: INTERNAL_SERVER_ERROR,
    };
  }

  if (!isMember) {
    return {
      verified: false,
      redirectUrl: '/dashboard',
      error: ROOM_MEMBER_NOT_FOUND_ERROR,
    };
  }

  return {
    verified: true,
    user,
  };
}

export async function getRoomMembers(roomId: string): Promise<RoomMembersSelectByRoomIdResult> {
  const { data, error } = await selectRoomMembersByRoomId(roomId);

  if (error) {
    console.error('[Error in Server Room Member Service]:', { roomId, error });
    throw new AppError(INTERNAL_SERVER_ERROR.code, INTERNAL_SERVER_ERROR.message);
  }

  return RoomMembersSelectByRoomIdResultSchema.parse(data);
}
