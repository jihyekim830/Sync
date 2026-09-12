'use server';

import { nanoid } from 'nanoid';

import { insertRoom } from '@/entities/room/api/db-queries';
import { type RoomInsertResult } from '@/entities/room/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';

const ERROR_MESSAGE = {
  room_name: '채팅방 이름을 입력해 주세요.',
  login: '로그인 후 채팅방을 생성할 수 있습니다.',
  room_create_failure: '채팅방 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.',
};

export default async function createRoomAction(
  _previousState: ActionState<RoomInsertResult>,
  formData: FormData,
): Promise<ActionState<RoomInsertResult>> {
  const roomName = String(formData.get('roomName') || '').trim();
  if (!roomName) return { status: 'error', data: null, message: ERROR_MESSAGE.room_name };

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: 'error', data: null, message: ERROR_MESSAGE.login };

  const { data: createdRoom, error } = await insertRoom({
    host_id: user.id,
    invite_code: nanoid(),
    name: roomName,
  });
  if (!createdRoom || error) {
    console.error('[DB Error in creating room]:', {
      hostId: user.id,
      roomName,
      error,
    });
    return {
      status: 'error',
      data: null,
      message: ERROR_MESSAGE.room_create_failure,
    };
  }

  return {
    status: 'success',
    data: {
      id: createdRoom.id,
      inviteCode: createdRoom.invite_code,
    },
  };
}
