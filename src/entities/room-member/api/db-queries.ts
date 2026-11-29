import {
  type RawJoinedRoomIdsSelectByUserIdResult,
  RawJoinedRoomIdsSelectByUserIdResultSchema,
  type RawRoomMember,
  type RawRoomMemberDeleteByRoomIdAndUserIdArgs,
  RawRoomMemberSchema,
  type RawRoomMemberSelectByRoomIdAndUserIdArgs,
  type RawRoomMemberSelectCountResult,
  RawRoomMemberSelectCountResultSchema,
  type RawRoomMembersSelectByRoomIdResult,
  RawRoomMembersSelectByRoomIdResultSchema,
  type RawRoomMemberUpsertArgs,
  type RawRoomMemberUpsertResult,
  RawRoomMemberUpsertResultSchema,
} from '@/entities/room-member/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type DbResult } from '@/shared/model/db-query';
import { ROOM_MEMBER_NOT_FOUND_ERROR, ZOD_VALIDATION_ERROR } from '@/shared/model/error';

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

export async function selectRoomMemberByRoomIdAndUserId({
  room_id,
  user_id,
}: RawRoomMemberSelectByRoomIdAndUserIdArgs): Promise<DbResult<RawRoomMember>> {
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

export async function selectRoomMemberExistsByRoomIdAndUserId({
  room_id,
  user_id,
}: RawRoomMemberSelectByRoomIdAndUserIdArgs): Promise<DbResult<boolean>> {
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

export async function selectRoomMembersByRoomId(
  roomId: string,
): Promise<DbResult<RawRoomMembersSelectByRoomIdResult>> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from('room_members')
    .select('room_id, user_id, joined_at, user:users(id, nickname, profile_img)')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }

  const parsed = RawRoomMembersSelectByRoomIdResultSchema.safeParse(data ?? []);
  if (!parsed.success) {
    return { data: null, error: ZOD_VALIDATION_ERROR };
  }

  return { data: parsed.data, error: null };
}

export async function deleteRoomMemberByRoomIdAndUserId({
  room_id,
  user_id,
}: RawRoomMemberDeleteByRoomIdAndUserIdArgs): Promise<DbResult<null>> {
  const supabase = await createServerClient();

  const { error } = await supabase
    .from('room_members')
    .delete()
    .eq('room_id', room_id)
    .eq('user_id', user_id);

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }

  return { data: null, error: null };
}

export async function selectJoinedRoomIdsByUserId(
  userId: string,
): Promise<DbResult<RawJoinedRoomIdsSelectByUserIdResult>> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from('room_members')
    .select('room_id')
    .eq('user_id', userId);

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }

  const parsed = RawJoinedRoomIdsSelectByUserIdResultSchema.safeParse(data ?? []);
  if (!parsed.success) {
    return { data: null, error: ZOD_VALIDATION_ERROR };
  }

  return { data: parsed.data, error: null };
}
