import {
  type RawRoomInsertArgs,
  type RawRoomInsertResult,
  RawRoomInsertResultSchema,
  type RawRoomSelectByIdResult,
  RawRoomSelectByIdResultSchema,
  type RawRoomSelectByInviteCodeResult,
  RawRoomSelectByInviteCodeResultSchema,
} from '@/entities/room/model/schema';
import { createAdminClient } from '@/shared/lib/supabase/admin';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type DbResult } from '@/shared/model/db-query';
import { ZOD_VALIDATION_ERROR } from '@/shared/model/error';

import 'server-only';

export async function insertRoom({
  host_id,
  invite_code,
  name,
}: RawRoomInsertArgs): Promise<DbResult<RawRoomInsertResult>> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from('rooms')
    .insert({ host_id, invite_code, name })
    .select('id, invite_code')
    .single();

  if (error)
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };

  const parsed = RawRoomInsertResultSchema.safeParse(data);
  if (!parsed.success) {
    return {
      data: null,
      error: ZOD_VALIDATION_ERROR,
    };
  }

  return { data: parsed.data, error: null };
}

export async function selectRoomByInviteCode(
  inviteCode: string,
): Promise<DbResult<RawRoomSelectByInviteCodeResult | null>> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from('rooms')
    .select('id, status, max_user')
    .eq('invite_code', inviteCode)
    .maybeSingle();

  if (error)
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };

  if (!data) {
    return { data: null, error: null };
  }

  const parsed = RawRoomSelectByInviteCodeResultSchema.safeParse(data);
  if (!parsed.success) {
    return {
      data: null,
      error: ZOD_VALIDATION_ERROR,
    };
  }

  return { data: parsed.data, error: null };
}

export async function selectRoomById(
  roomId: string,
  options?: { useAdmin?: boolean },
): Promise<DbResult<RawRoomSelectByIdResult | null>> {
  const supabase = options?.useAdmin ? createAdminClient() : await createServerClient();

  const { data, error } = await supabase
    .from('rooms')
    .select('id, host_id, invite_code, name, status, max_user')
    .eq('id', roomId)
    .maybeSingle();

  if (error)
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };

  if (!data) {
    return { data: null, error: null };
  }

  const parsed = RawRoomSelectByIdResultSchema.safeParse(data);
  if (!parsed.success) {
    return {
      data: null,
      error: ZOD_VALIDATION_ERROR,
    };
  }

  return { data: parsed.data, error: null };
}
