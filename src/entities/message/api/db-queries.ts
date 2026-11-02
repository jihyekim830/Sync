import {
  type RawMessageInsertArgs,
  type RawMessageSelectByIdArgs,
  type RawMessageSelectByIdResult,
  RawMessageSelectByIdResultSchema,
  type RawMessagesSelectByRoomIdArgs,
  type RawMessageWithUser,
  RawMessageWithUserSchema,
} from '@/entities/message/model/schema';
import { selectRoomMemberByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type DbResult } from '@/shared/model/db-query';
import { ERROR_CODES, ZOD_VALIDATION_ERROR } from '@/shared/model/error';

export const MESSAGE_PAGE_SIZE = 30;

export async function selectMessagesByRoomId({
  room_id,
  user_id,
  cursor,
}: RawMessagesSelectByRoomIdArgs): Promise<DbResult<RawMessageWithUser[]>> {
  const supabase = await createServerClient();
  const { data: member, error: memberError } = await selectRoomMemberByRoomIdAndUserId({
    room_id,
    user_id,
  });

  if (memberError) {
    return { data: null, error: memberError };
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
    .limit(MESSAGE_PAGE_SIZE + 1);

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
  return { data: messages, error: null };
}

const DUPLICATED_ERROR_CODE = '23505';

export async function insertMessage({
  id,
  room_id,
  user_id,
  content,
  type,
}: RawMessageInsertArgs): Promise<DbResult<RawMessageWithUser>> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('messages')
    .insert({ id, room_id, user_id, content, type })
    .select(
      'id, room_id, user_id, content, type, created_at, user:users(id, nickname, profile_img)',
    )
    .single();

  if (error || !data) {
    const isDuplicated = error?.code === DUPLICATED_ERROR_CODE;
    const code = isDuplicated
      ? ERROR_CODES.MESSAGE.ID_CONFLICT
      : (error?.code ?? ERROR_CODES.SYSTEM.DATABASE_ERROR);

    return {
      data: null,
      error: {
        code,
        message: error?.message ?? '메시지를 전송하지 못했습니다.',
        details: error?.details,
      },
    };
  }

  const parsed = RawMessageWithUserSchema.safeParse(data);
  if (!parsed.success) {
    return { data: null, error: ZOD_VALIDATION_ERROR };
  }

  return { data: parsed.data, error: null };
}

export async function selectMessageById({
  id,
  room_id,
  user_id,
}: RawMessageSelectByIdArgs): Promise<DbResult<RawMessageSelectByIdResult>> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('messages')
    .select(
      'id, room_id, user_id, content, type, created_at, user:users(id, nickname, profile_img)',
    )
    .eq('id', id)
    .eq('room_id', room_id)
    .eq('user_id', user_id)
    .maybeSingle();

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }

  const parsed = RawMessageSelectByIdResultSchema.safeParse(data);
  if (!parsed.success) {
    return { data: null, error: ZOD_VALIDATION_ERROR };
  }

  return { data: parsed.data, error: null };
}
