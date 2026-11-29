import { NextRequest, NextResponse } from 'next/server';

import {
  insertMessage,
  MESSAGE_PAGE_SIZE,
  selectMessageById,
  selectMessagesByRoomId,
} from '@/entities/message/api/db-queries';
import {
  MessageIdSchema,
  type RawMessagesSelectByRoomIdResult,
  type RawMessageWithUser,
} from '@/entities/message/model/schema';
import { RoomIdSchema } from '@/entities/room/model/schema';
import {
  selectRoomMemberByRoomIdAndUserId,
  selectRoomMemberExistsByRoomIdAndUserId,
} from '@/entities/room-member/api/db-queries';
import { getAuthenticatedUser } from '@/shared/api/auth';
import {
  type ApiErrorResponse,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
  MESSAGE_CONTENT_INVALID_ERROR,
  MESSAGE_ID_CONFLICT_ERROR,
  MESSAGE_ID_INVALID_ERROR,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

const MAX_TEXT_MESSAGE_LENGTH = 2_000;
const MESSAGE_IMAGE_BUCKET = 'messages';

function isValidMessageImageUrl(content: string, roomId: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!supabaseUrl) return false;

  try {
    const expectedStorageUrl = new URL(
      `/storage/v1/object/public/${MESSAGE_IMAGE_BUCKET}/${roomId}/`,
      supabaseUrl,
    );
    const imageUrl = new URL(content);

    return (
      imageUrl.origin === expectedStorageUrl.origin &&
      imageUrl.pathname.startsWith(expectedStorageUrl.pathname) &&
      imageUrl.pathname.length > expectedStorageUrl.pathname.length &&
      !imageUrl.pathname.slice(expectedStorageUrl.pathname.length).includes('%') &&
      !imageUrl.search &&
      !imageUrl.hash
    );
  } catch {
    return false;
  }
}

export async function GET(
  request: NextRequest | Request,
  context: { params: Promise<{ roomId: string }> },
) {
  const { user, error } = await getAuthenticatedUser();

  if (error) {
    const status = error.code === ERROR_CODES.AUTH.UNAUTHORIZED ? 401 : 500;
    return NextResponse.json<ApiErrorResponse>({ error }, { status });
  }

  const { roomId } = await context.params;

  if (!RoomIdSchema.safeParse(roomId).success) {
    return NextResponse.json<ApiErrorResponse>({ error: ROOM_ID_INVALID_ERROR }, { status: 400 });
  }

  const { data: member, error: membershipError } = await selectRoomMemberByRoomIdAndUserId({
    room_id: roomId,
    user_id: user.id,
  });

  if (membershipError) {
    if (membershipError.code === ERROR_CODES.ROOM.MEMBER_NOT_FOUND) {
      return NextResponse.json<ApiErrorResponse>(
        { error: ROOM_MEMBER_NOT_FOUND_ERROR },
        { status: 403 },
      );
    }

    console.error('[DB Error in membership check]:', {
      roomId,
      userId: user.id,
      error: membershipError,
    });
    return NextResponse.json<ApiErrorResponse>({ error: INTERNAL_SERVER_ERROR }, { status: 500 });
  }

  const url = new URL(request.url);
  const cursor = url.searchParams.get('cursor') ?? undefined;
  const { data, error: dbError } = await selectMessagesByRoomId({
    room_id: roomId,
    joined_at: member.joined_at,
    cursor,
  });

  if (dbError) {
    console.error('[DB Error in fetching messages]:', {
      roomId,
      userId: user.id,
      cursor,
      error: dbError,
    });
    return NextResponse.json<ApiErrorResponse>({ error: INTERNAL_SERVER_ERROR }, { status: 500 });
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

export async function POST(
  request: NextRequest | Request,
  context: { params: Promise<{ roomId: string }> },
) {
  const { user, error } = await getAuthenticatedUser();

  if (error) {
    const status = error.code === ERROR_CODES.AUTH.UNAUTHORIZED ? 401 : 500;
    return NextResponse.json<ApiErrorResponse>({ error }, { status });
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

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== 'object') {
    return NextResponse.json<ApiErrorResponse>(
      { error: MESSAGE_CONTENT_INVALID_ERROR },
      { status: 400 },
    );
  }

  const { id: rawId, type, content: rawContent } = body as Record<string, unknown>;

  if (type !== 'TEXT' && type !== 'IMAGE') {
    return NextResponse.json<ApiErrorResponse>(
      { error: MESSAGE_CONTENT_INVALID_ERROR },
      { status: 400 },
    );
  }

  const content = typeof rawContent === 'string' ? rawContent.trim() : '';

  if (!content) {
    return NextResponse.json<ApiErrorResponse>(
      { error: MESSAGE_CONTENT_INVALID_ERROR },
      { status: 400 },
    );
  }

  if (type === 'TEXT' && content.length > MAX_TEXT_MESSAGE_LENGTH) {
    return NextResponse.json<ApiErrorResponse>(
      { error: MESSAGE_CONTENT_INVALID_ERROR },
      { status: 400 },
    );
  }

  const parsedMessageId = MessageIdSchema.safeParse(rawId);

  if (!parsedMessageId.success) {
    return NextResponse.json<ApiErrorResponse>(
      { error: MESSAGE_ID_INVALID_ERROR },
      { status: 400 },
    );
  }

  const id = parsedMessageId.data;

  if (type === 'IMAGE' && !isValidMessageImageUrl(content, roomId)) {
    return NextResponse.json<ApiErrorResponse>(
      { error: MESSAGE_CONTENT_INVALID_ERROR },
      { status: 400 },
    );
  }

  const { data, error: insertError } = await insertMessage({
    id,
    room_id: roomId,
    user_id: user.id,
    content,
    type,
  });

  if (insertError?.code === ERROR_CODES.MESSAGE.ID_CONFLICT) {
    const { data: existingMessage, error: existingMessageError } = await selectMessageById({
      id,
      room_id: roomId,
      user_id: user.id,
    });

    if (existingMessageError) {
      console.error('[DB Error while resolving duplicate message]:', {
        messageId: id,
        roomId,
        userId: user.id,
        error: existingMessageError,
      });
      return NextResponse.json<ApiErrorResponse>({ error: INTERNAL_SERVER_ERROR }, { status: 500 });
    }

    if (existingMessage && existingMessage.type === type && existingMessage.content === content) {
      return NextResponse.json<RawMessageWithUser>(existingMessage, { status: 200 });
    }

    return NextResponse.json<ApiErrorResponse>(
      { error: MESSAGE_ID_CONFLICT_ERROR },
      { status: 409 },
    );
  }

  if (insertError) {
    console.error('[DB Error in sending message]:', {
      messageId: id,
      roomId,
      userId: user.id,
      type,
      error: insertError,
    });
    return NextResponse.json<ApiErrorResponse>({ error: INTERNAL_SERVER_ERROR }, { status: 500 });
  }

  return NextResponse.json<RawMessageWithUser>(data, { status: 201 });
}
