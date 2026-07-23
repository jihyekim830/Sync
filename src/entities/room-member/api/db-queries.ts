import {
  type RawRoomMember,
  RawRoomMemberSchema,
  type RawRoomMemberSelectArgs,
  type RawRoomMemberSelectCountResult,
  RawRoomMemberSelectCountResultSchema,
  type RawRoomMemberUpsertArgs,
  type RawRoomMemberUpsertResult,
  RawRoomMemberUpsertResultSchema,
} from '@/entities/room-member/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type DbResult } from '@/shared/model/db-query';
import { ERROR_CODES, ZOD_VALIDATION_ERROR } from '@/shared/model/error';

export const ROOM_MEMBER_NOT_FOUND_ERROR = {
  code: ERROR_CODES.ROOM.MEMBER_NOT_FOUND,
  message: '채팅방 참여 정보를 찾을 수 없습니다.',
} as const;

export async function selectRoomMemberCount(
  roomId: string,
): Promise<DbResult<RawRoomMemberSelectCountResult>> {
  const supabase = await createServerClient();

  const { count, error } = await supabase
    .from('room_members')
    .select('*', { count: 'exact', head: true })
    .eq('room_id', roomId);

  if (error)
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };

  const parsed = RawRoomMemberSelectCountResultSchema.safeParse({ count });
  if (!parsed.success) {
    return {
      data: null,
      error: ZOD_VALIDATION_ERROR,
    };
  }

  return { data: parsed.data, error: null };
}

export async function upsertRoomMember({
  room_id,
  user_id,
}: RawRoomMemberUpsertArgs): Promise<DbResult<RawRoomMemberUpsertResult>> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from('room_members')
    .upsert({ room_id, user_id })
    .select('room_id, user_id')
    .single();

  if (error)
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };

  const parsed = RawRoomMemberUpsertResultSchema.safeParse(data);
  if (!parsed.success) {
    return {
      data: null,
      error: ZOD_VALIDATION_ERROR,
    };
  }

  return { data: parsed.data, error: null };
}

export async function selectRoomMember({
  room_id,
  user_id,
}: RawRoomMemberSelectArgs): Promise<DbResult<RawRoomMember>> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from('room_members')
    .select('room_id, user_id, joined_at')
    .eq('room_id', room_id)
    .eq('user_id', user_id)
    .maybeSingle();

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }

  if (!data) {
    return { data: null, error: ROOM_MEMBER_NOT_FOUND_ERROR };
  }

  const parsed = RawRoomMemberSchema.safeParse(data);
  if (!parsed.success) {
    return { data: null, error: ZOD_VALIDATION_ERROR };
  }

  return { data: parsed.data, error: null };
}

export async function selectRoomMemberExists({
  room_id,
  user_id,
}: RawRoomMemberSelectArgs): Promise<DbResult<boolean>> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from('room_members')
    .select('room_id')
    .eq('room_id', room_id)
    .eq('user_id', user_id)
    .maybeSingle();

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }
  return { data: data !== null, error: null };
}
