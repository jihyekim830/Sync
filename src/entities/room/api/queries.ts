import {
  type RawRoomInsertArgs,
  type RawRoomInsertResult,
  RawRoomInsertResultSchema,
} from '@/entities/room/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type DbResult } from '@/shared/model/result';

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
      error: { code: 'ZOD_VALIDATION_ERROR', message: 'DB 응답 데이터가 정의된 규격과 다릅니다.' },
    };
  }

  return { data: parsed.data, error: null };
}
