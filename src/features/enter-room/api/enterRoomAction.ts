'use server';

import { selectRoomByInviteCode } from '@/entities/room/api/db-queries';
import { type RoomEnterResult } from '@/entities/room/model/schema';
import { selectRoomMemberCount, upsertRoomMember } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import {
  AUTH_UNAUTHORIZED_ERROR,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
  ROOM_COMPLETED_ERROR,
  ROOM_FULL_ERROR,
  ROOM_NOT_FOUND_ERROR,
} from '@/shared/model/error';

const ERROR_MESSAGE = {
  invite_code: '초대 코드를 입력해 주세요.',
};

export default async function enterRoomAction(
  _previousState: ActionState<RoomEnterResult>,
  formData: FormData,
): Promise<ActionState<RoomEnterResult>> {
  const inviteCode = String(formData.get('inviteCode') || '').trim();
  if (!inviteCode) {
    return {
      status: 'error',
      data: null,
      error: {
        code: ERROR_CODES.REQUEST.INPUT_INVALID,
        message: ERROR_MESSAGE.invite_code,
      },
    };
  }

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      status: 'error',
      data: null,
      error: AUTH_UNAUTHORIZED_ERROR,
    };
  }

  const { data: room, error: roomError } = await selectRoomByInviteCode(inviteCode);
  if (roomError) {
    console.error('[DB Error in room lookup by invite code]:', {
      inviteCode,
      error: roomError,
    });
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  if (!room) {
    return {
      status: 'error',
      data: null,
      error: ROOM_NOT_FOUND_ERROR,
    };
  }

  if (room.status === 'COMPLETED') {
    return {
      status: 'error',
      data: null,
      error: ROOM_COMPLETED_ERROR,
    };
  }

  const { data: memberCount, error: memberCountError } = await selectRoomMemberCount(room.id);
  if (memberCountError) {
    console.error('[DB Error in room capacity exceed check]:', {
      roomId: room.id,
      error: memberCountError,
    });
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  if ((memberCount.count ?? 0) >= room.max_user) {
    return {
      status: 'error',
      data: null,
      error: ROOM_FULL_ERROR,
    };
  }

  const { data: roomMember, error: roomMemberError } = await upsertRoomMember({
    room_id: room.id,
    user_id: user.id,
  });
  if (roomMemberError) {
    console.error('[DB Error in joining room]:', {
      roomId: room.id,
      userId: user.id,
      error: roomMemberError,
    });
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  return {
    status: 'success',
    data: {
      id: roomMember.room_id,
    },
    error: null,
  };
}
