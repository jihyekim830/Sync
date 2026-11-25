import { MESSAGE_PAGE_SIZE, selectMessagesByRoomId } from '@/entities/message/api/db-queries';
import {
  type MessagesSelectByRoomIdResult,
  MessagesSelectByRoomIdResultSchema,
} from '@/entities/message/model/schema';
import { AppError, ERROR_CODES } from '@/shared/model/error';

import 'server-only';

export async function getMessages(
  roomId: string,
  joinedAt: Date,
): Promise<MessagesSelectByRoomIdResult> {
  const { data, error } = await selectMessagesByRoomId({
    room_id: roomId,
    joined_at: joinedAt,
  });

  if (error) {
    console.error('[DB Error in Server Message Service]:', error.message, error.details);
    throw new AppError(
      ERROR_CODES.SYSTEM.DATABASE_ERROR,
      '메시지를 불러오는 중 오류가 발생했습니다.',
    );
  }

  const has_more = data.length > MESSAGE_PAGE_SIZE;
  const slicedData = has_more ? data.slice(1) : data;

  const oldestMessage = slicedData[0];
  const next_cursor = has_more && oldestMessage ? oldestMessage.created_at.toISOString() : null;

  return MessagesSelectByRoomIdResultSchema.parse({
    messages: slicedData,
    next_cursor,
    has_more,
  });
}
