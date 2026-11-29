import { NextRequest, NextResponse } from 'next/server';

import { RoomIdSchema } from '@/entities/room/model/schema';
import { selectRoomMemberExistsByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { getAuthenticatedUser } from '@/shared/api/auth';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  type ApiErrorResponse,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

const IMAGE_MIME_TO_EXTENSION: Record<string, string> = {
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
};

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

  const formData = await request.formData().catch(() => null);

  if (!formData) {
    return NextResponse.json<ApiErrorResponse>(
      {
        error: {
          code: ERROR_CODES.MESSAGE.IMAGE_INVALID,
          message: '유효하지 않은 요청 형식입니다.',
        },
      },
      { status: 400 },
    );
  }

  const image = formData.get('image');

  if (!image || typeof image === 'string') {
    return NextResponse.json<ApiErrorResponse>(
      {
        error: {
          code: ERROR_CODES.MESSAGE.IMAGE_INVALID,
          message: '이미지 파일이 업로드되지 않았거나 올바른 파일 형식이 아닙니다.',
        },
      },
      { status: 400 },
    );
  }

  const fileExtension = IMAGE_MIME_TO_EXTENSION[image.type];

  if (image.size === 0 || image.size > MAX_IMAGE_SIZE || !fileExtension) {
    return NextResponse.json<ApiErrorResponse>(
      {
        error: {
          code: ERROR_CODES.MESSAGE.IMAGE_INVALID,
          message: '지원하지 않는 이미지 형식이거나 크기가 5MB를 초과했습니다.',
        },
      },
      { status: 400 },
    );
  }

  const supabase = await createServerClient();
  const uploadPath = `${roomId}/${crypto.randomUUID()}.${fileExtension}`;
  const { error: uploadError } = await supabase.storage.from('messages').upload(uploadPath, image, {
    contentType: image.type,
  });

  if (uploadError) {
    console.error('[Storage Error in image upload]:', {
      roomId,
      userId: user.id,
      uploadPath,
      contentType: image.type,
      size: image.size,
      error: uploadError,
    });
    return NextResponse.json<ApiErrorResponse>({ error: INTERNAL_SERVER_ERROR }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from('messages').getPublicUrl(uploadPath);

  return NextResponse.json({ image_url: publicUrl, storage_path: uploadPath }, { status: 201 });
}
