import { NextRequest, NextResponse } from 'next/server';

import { MESSAGE_PAGE_SIZE, selectMessagesByRoomId } from '@/entities/message/api/db-queries';
import { type RawMessagesSelectByRoomIdResult } from '@/entities/message/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ApiErrorResponse, ERROR_CODES, type ErrorCode } from '@/shared/model/error';

export const runtime = 'edge';

export async function GET(
  request: NextRequest | Request,
  context: { params: Promise<{ roomId: string }> },
) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json<ApiErrorResponse>(
      {
        error: {
          code: ERROR_CODES.AUTH.UNAUTHORIZED,
          message: '로그인이 필요합니다.',
        },
      },
      { status: 401 },
    );
  }

  const { roomId } = await context.params;
  const url = new URL(request.url);
  const cursor = url.searchParams.get('cursor') ?? undefined;

  const { data, error } = await selectMessagesByRoomId({
    room_id: roomId,
    user_id: user.id,
    cursor,
  });

  if (error) {
    const isKnownErrorCode = (code: string | undefined): code is ErrorCode => {
      if (!code) return false;
      return (
        code === ERROR_CODES.ROOM.MEMBER_NOT_FOUND ||
        code === ERROR_CODES.SYSTEM.ZOD_VALIDATION_ERROR
      );
    };

    const code = isKnownErrorCode(error.code) ? error.code : ERROR_CODES.SYSTEM.DATABASE_ERROR;
    const status = code === ERROR_CODES.ROOM.MEMBER_NOT_FOUND ? 403 : 500;

    console.error('[DB Error in Route Handler]:', error.message, error.details);

    return NextResponse.json<ApiErrorResponse>(
      {
        error: {
          code,
          message: '메시지를 불러오는 중 오류가 발생했습니다.',
        },
      },
      { status },
    );
  }

  const has_more = data.length > MESSAGE_PAGE_SIZE;
  const slicedData = has_more ? data.slice(1) : data;

  const oldestMessage = slicedData[0];
  const next_cursor = has_more && oldestMessage ? oldestMessage.created_at.toISOString() : null;

  return NextResponse.json<RawMessagesSelectByRoomIdResult>(
    {
      messages: slicedData,
      next_cursor,
      has_more,
    },
    { status: 200 },
  );
}
