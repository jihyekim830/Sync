import {
  type RawRoomMemberSelectCountResult,
  RawRoomMemberSelectCountResultSchema,
  type RawRoomMemberUpsertArgs,
  type RawRoomMemberUpsertResult,
  RawRoomMemberUpsertResultSchema,
} from '@/entities/room-member/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type DbResult } from '@/shared/model/db-query';
import { ZOD_VALIDATION_ERROR } from '@/shared/model/error';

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
