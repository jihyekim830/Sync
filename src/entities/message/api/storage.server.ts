import { createAdminClient } from '@/shared/lib/supabase/admin';
import { type DbResult } from '@/shared/model/db-query';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';

import 'server-only';

const MESSAGE_IMAGE_BUCKET = 'messages';
const STORAGE_LIST_LIMIT = 100;

export async function deleteRoomMessageImages(roomId: string): Promise<DbResult<null>> {
  const supabase = createAdminClient();

  while (true) {
    const { data: files, error: listError } = await supabase.storage
      .from(MESSAGE_IMAGE_BUCKET)
      .list(roomId, { limit: STORAGE_LIST_LIMIT, offset: 0 });

    if (listError) {
      console.error('[Storage Error in listing room message images]:', {
        roomId,
        error: listError,
      });
      return {
        data: null,
        error: INTERNAL_SERVER_ERROR,
      };
    }

    if (!files || files.length === 0) {
      return { data: null, error: null };
    }

    const filePaths = files.map((file) => `${roomId}/${file.name}`);
    const { error: removeError } = await supabase.storage
      .from(MESSAGE_IMAGE_BUCKET)
      .remove(filePaths);

    if (removeError) {
      console.error('[Storage Error in removing room message images]:', {
        roomId,
        error: removeError,
      });
      return {
        data: null,
        error: INTERNAL_SERVER_ERROR,
      };
    }

    if (files.length < STORAGE_LIST_LIMIT) {
      return { data: null, error: null };
    }
  }
}
