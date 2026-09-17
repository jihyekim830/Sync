'use server';

import { nanoid } from 'nanoid';

import { insertRoom } from '@/entities/room/api/db-queries';
import { type RoomInsertResult } from '@/entities/room/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import { AUTH_UNAUTHORIZED_ERROR, ERROR_CODES, INTERNAL_SERVER_ERROR } from '@/shared/model/error';

const ERROR_MESSAGE = {
  room_name: '채팅방 이름을 입력해 주세요.',
};

export default async function createRoomAction(
  _previousState: ActionState<RoomInsertResult>,
  formData: FormData,
): Promise<ActionState<RoomInsertResult>> {
  const roomName = String(formData.get('roomName') || '').trim();
  if (!roomName) {
    return {
      status: 'error',
      data: null,
      error: {
        code: ERROR_CODES.REQUEST.INPUT_INVALID,
        message: ERROR_MESSAGE.room_name,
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

  const { data: createdRoom, error } = await insertRoom({
    host_id: user.id,
    invite_code: nanoid(),
    name: roomName,
  });
  if (error) {
    console.error('[DB Error in creating room]:', {
      hostId: user.id,
      roomName,
      error,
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
      id: createdRoom.id,
      inviteCode: createdRoom.invite_code,
    },
    error: null,
  };
}
