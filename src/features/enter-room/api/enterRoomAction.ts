'use server';

import { selectRoomByInviteCode } from '@/entities/room/api/db-queries';
import { type RoomEnterResult, RoomEnterResultSchema } from '@/entities/room/model/schema';
import { selectRoomMemberCount, upsertRoomMember } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';

const ERROR_MESSAGE = {
  invite_code: '초대 코드를 입력해 주세요.',
  login: '로그인 후 채팅방에 입장할 수 있습니다.',
  invalid_invite_code: '유효하지 않은 초대 코드입니다.',
  completed_room: '종료된 채팅방입니다.',
  room_full: '채팅방 정원이 가득 찼습니다.',
  room_members_count_failure: '채팅방 참여 인원 확인에 실패했습니다. 잠시 후 다시 시도해 주세요.',
  room_join_failure: '채팅방 입장에 실패했습니다. 잠시 후 다시 시도해 주세요.',
};

export default async function enterRoomAction(
  _previousState: ActionState<RoomEnterResult>,
  formData: FormData,
): Promise<ActionState<RoomEnterResult>> {
  const inviteCode = String(formData.get('inviteCode') || '').trim();
  if (!inviteCode) return { status: 'error', data: null, message: ERROR_MESSAGE.invite_code };

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: 'error', data: null, message: ERROR_MESSAGE.login };

  const { data: room, error: roomError } = await selectRoomByInviteCode(inviteCode);
  if (!room || roomError) {
    if (roomError) {
      console.error('[DB Error in room lookup by invite code]:', {
        inviteCode,
        error: roomError,
      });
    }
    return { status: 'error', data: null, message: ERROR_MESSAGE.invalid_invite_code };
  }

  if (room.status === 'COMPLETED')
    return { status: 'error', data: null, message: ERROR_MESSAGE.completed_room };

  const { data: memberCount, error: memberCountError } = await selectRoomMemberCount(room.id);
  if (!memberCount || memberCountError) {
    console.error('[DB Error in room capacity exceed check]:', {
      roomId: room.id,
      error: memberCountError,
    });
    return {
      status: 'error',
      data: null,
      message: ERROR_MESSAGE.room_members_count_failure,
    };
  }

  if ((memberCount.count ?? 0) >= room.max_user)
    return { status: 'error', data: null, message: ERROR_MESSAGE.room_full };

  const { data: roomMember, error: roomMemberError } = await upsertRoomMember({
    room_id: room.id,
    user_id: user.id,
  });
  if (!roomMember || roomMemberError) {
    console.error('[DB Error in joining room]:', {
      roomId: room.id,
      userId: user.id,
      error: roomMemberError,
    });
    return {
      status: 'error',
      data: null,
      message: ERROR_MESSAGE.room_join_failure,
    };
  }

  return {
    status: 'success',
    data: RoomEnterResultSchema.parse({ id: roomMember.room_id }),
  };
}
