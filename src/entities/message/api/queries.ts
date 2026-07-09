import {
  type RawMessagesSelectByRoomIdArgs,
  type RawMessagesSelectByRoomIdResult,
  RawMessagesSelectByRoomIdResultSchema,
  RawMessageWithUserSchema,
} from '@/entities/message/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type DbResult, ZOD_VALIDATION_ERROR } from '@/shared/model/result';

const MESSAGE_PAGE_SIZE = 30;

const ROOM_MEMBER_NOT_FOUND_ERROR = {
  code: 'ROOM_MEMBER_NOT_FOUND',
  message: '채팅방 참여 정보를 찾을 수 없습니다.',
} as const;

export async function selectMessagesByRoomId({
  room_id,
  user_id,
  cursor,
}: RawMessagesSelectByRoomIdArgs): Promise<DbResult<RawMessagesSelectByRoomIdResult>> {
  const supabase = await createServerClient();

  const { data: member, error: memberError } = await supabase
    .from('room_members')
    .select('joined_at')
    .eq('room_id', room_id)
    .eq('user_id', user_id)
    .single();

  if (memberError || !member?.joined_at) {
    return { data: null, error: ROOM_MEMBER_NOT_FOUND_ERROR };
  }

  let query = supabase
    .from('messages')
    .select(
      'id, room_id, user_id, content, type, created_at, user:users(id, nickname, profile_img)',
    )
    .eq('room_id', room_id)
    .gte('created_at', new Date(member.joined_at).toISOString());

  if (cursor) {
    query = query.lt('created_at', cursor);
  }

  const { data, error } = await query
    .order('created_at', { ascending: false })
    .limit(MESSAGE_PAGE_SIZE);

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }

  const parsed = RawMessageWithUserSchema.array().safeParse(data ?? []);
  if (!parsed.success) {
    return { data: null, error: ZOD_VALIDATION_ERROR };
  }

  const messages = [...parsed.data].reverse();
  const oldestMessage = messages[0];
  const next_cursor = oldestMessage ? oldestMessage.created_at.toISOString() : null;
  const has_more = parsed.data.length === MESSAGE_PAGE_SIZE;

  const result = RawMessagesSelectByRoomIdResultSchema.safeParse({
    messages,
    next_cursor,
    has_more,
  });

  if (!result.success) {
    return { data: null, error: ZOD_VALIDATION_ERROR };
  }
  return { data: result.data, error: null };
}
