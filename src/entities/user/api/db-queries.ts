import {
  type RawUser,
  RawUserSchema,
  type RawUserSelectByIdArgs,
} from '@/entities/user/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type DbResult } from '@/shared/model/db-query';
import { USER_NOT_FOUND_ERROR, ZOD_VALIDATION_ERROR } from '@/shared/model/error';

export async function selectUserById({ id }: RawUserSelectByIdArgs): Promise<DbResult<RawUser>> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from('users')
    .select('id, nickname, email, profile_img, created_at')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message, details: error.details },
    };
  }

  if (!data) {
    return {
      data: null,
      error: USER_NOT_FOUND_ERROR,
    };
  }

  const parsed = RawUserSchema.safeParse(data);
  if (!parsed.success) {
    return { data: null, error: ZOD_VALIDATION_ERROR };
  }

  return { data: parsed.data, error: null };
}
