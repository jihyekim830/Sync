import { NextRequest, NextResponse } from 'next/server';

import { MESSAGE_PAGE_SIZE, selectMessagesByRoomId } from '@/entities/message/api/db-queries';
import { type RawMessagesSelectByRoomIdResult } from '@/entities/message/model/schema';
import { selectRoomMemberExists } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  type ApiErrorResponse,
  AUTH_UNAUTHORIZED_ERROR,
  ERROR_CODES,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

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
    return NextResponse.json<ApiErrorResponse>({ error: AUTH_UNAUTHORIZED_ERROR }, { status: 401 });
  }

  const { roomId } = await context.params;
  const { data: hasMembership, error: membershipError } = await selectRoomMemberExists({
    room_id: roomId,
    user_id: user.id,
  });

  if (membershipError) {
    console.error('[DB Error in membership check]:', membershipError.message);
    return NextResponse.json<ApiErrorResponse>(
      {
        error: {
          code: ERROR_CODES.SYSTEM.DATABASE_ERROR,
          message: '메시지를 불러오는 중 오류가 발생했습니다.',
        },
      },
      { status: 500 },
    );
  }

  if (!hasMembership) {
    return NextResponse.json<ApiErrorResponse>(
      { error: ROOM_MEMBER_NOT_FOUND_ERROR },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const cursor = url.searchParams.get('cursor') ?? undefined;
  const { data, error } = await selectMessagesByRoomId({
    room_id: roomId,
    user_id: user.id,
    cursor,
  });

  if (error || !data) {
    console.error('[DB Error in Route Handler]:', error?.message);
    return NextResponse.json<ApiErrorResponse>(
      {
        error: {
          code: ERROR_CODES.SYSTEM.DATABASE_ERROR,
          message: '메시지를 불러오는 중 오류가 발생했습니다.',
        },
      },
      { status: 500 },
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
