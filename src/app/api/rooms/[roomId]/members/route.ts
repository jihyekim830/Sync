import { NextRequest, NextResponse } from 'next/server';

import { RoomIdSchema } from '@/entities/room/model/schema';
import {
  selectRoomMemberExistsByRoomIdAndUserId,
  selectRoomMembersByRoomId,
} from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  type ApiErrorResponse,
  AUTH_UNAUTHORIZED_ERROR,
  INTERNAL_SERVER_ERROR,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

export async function GET(
  _request: NextRequest | Request,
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

  if (!RoomIdSchema.safeParse(roomId).success) {
    return NextResponse.json<ApiErrorResponse>({ error: ROOM_ID_INVALID_ERROR }, { status: 400 });
  }

  const { data: hasMembership, error: membershipError } =
    await selectRoomMemberExistsByRoomIdAndUserId({
      room_id: roomId,
      user_id: user.id,
    });

  if (membershipError) {
    console.error('[DB Error in membership check]:', {
      roomId,
      userId: user.id,
      error: membershipError,
    });
    return NextResponse.json<ApiErrorResponse>({ error: INTERNAL_SERVER_ERROR }, { status: 500 });
  }

  if (!hasMembership) {
    return NextResponse.json<ApiErrorResponse>(
      { error: ROOM_MEMBER_NOT_FOUND_ERROR },
      { status: 403 },
    );
  }

  const { data: members, error: membersError } = await selectRoomMembersByRoomId(roomId);

  if (membersError) {
    console.error('[DB Error in fetching room members]:', {
      roomId,
      error: membersError,
    });
    return NextResponse.json<ApiErrorResponse>({ error: INTERNAL_SERVER_ERROR }, { status: 500 });
  }

  return NextResponse.json(members, { status: 200 });
}
