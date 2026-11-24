'use server';

import { after } from 'next/server';

import { deleteRoomMessageImages } from '@/entities/message/api/storage.server';
import { selectRoomById } from '@/entities/room/api/db-queries';
import { selectJoinedRoomIdsByUserId } from '@/entities/room-member/api/db-queries';
import { type RoomMemberLeftBroadcastPayload } from '@/entities/room-member/model/schema';
import { ROOM_MEMBER_BROADCAST_EVENT } from '@/entities/room-member/model/types';
import { getAuthenticatedUser } from '@/shared/api/auth';
import { createAdminClient } from '@/shared/lib/supabase/admin';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import { AUTH_PERMISSION_DENIED_ERROR, INTERNAL_SERVER_ERROR } from '@/shared/model/error';

export default async function deleteAccountAction(): Promise<ActionState<null>> {
  const { user, error: authError } = await getAuthenticatedUser();
  if (authError) {
    return {
      status: 'error',
      data: null,
      error: authError,
    };
  }

  if (isTestAccount(user.email)) {
    return {
      status: 'error',
      data: null,
      error: AUTH_PERMISSION_DENIED_ERROR,
    };
  }

  const { data: joinedRooms, error: selectJoinedRoomsError } = await selectJoinedRoomIdsByUserId(
    user.id,
  );
  if (selectJoinedRoomsError) {
    console.error('[DB Error in fetching joined rooms before deleting account]:', {
      userId: user.id,
      error: selectJoinedRoomsError,
    });
  }

  const joinedRoomIds = joinedRooms?.map((room) => room.room_id) ?? [];

  const adminSupabase = createAdminClient();
  const { error: deleteUserError } = await adminSupabase.auth.admin.deleteUser(user.id);
  if (deleteUserError) {
    console.error('[Supabase Admin Error in deleting user]:', {
      userId: user.id,
      error: deleteUserError,
    });
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  const supabase = await createServerClient();
  await supabase.auth.signOut({ scope: 'local' });

  if (joinedRoomIds.length > 0) {
    after(async () => {
      await handleJoinedRooms(joinedRoomIds, user.id);
    });
  }

  return {
    status: 'success',
    data: null,
    error: null,
  };
}

function isTestAccount(email?: string) {
  if (!email) {
    return false;
  }

  return [process.env.TEST_USER_1_EMAIL!, process.env.TEST_USER_2_EMAIL!].includes(email);
}

async function handleJoinedRooms(roomIds: string[], userId: string) {
  const adminClient = createAdminClient();
  const results = await Promise.allSettled(
    roomIds.map(async (roomId) => {
      const { data: room, error: selectRoomError } = await selectRoomById(roomId, {
        useAdmin: true,
      });
      if (selectRoomError) {
        console.error('[DB Error in fetching room after deleting account]:', {
          roomId,
          userId,
          error: selectRoomError,
        });
        return;
      }

      if (room === null) {
        await deleteRoomMessageImages(roomId);
        return;
      }

      const channel = adminClient.channel(`room:${roomId}:members`, {
        config: { private: true },
      });
      const payload: RoomMemberLeftBroadcastPayload = { userId };
      const broadcastResult = await channel.httpSend(
        ROOM_MEMBER_BROADCAST_EVENT.MEMBER_LEFT,
        payload,
      );

      if (!broadcastResult.success) {
        console.error(
          '[Realtime Error in broadcasting MEMBER_LEFT event after deleting account]:',
          {
            roomId,
            userId,
            error: broadcastResult,
          },
        );
      }
    }),
  );

  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error('[Unexpected Error in cleaning up after deleting account]:', {
        roomId: roomIds[index],
        userId,
        error: result.reason,
      });
    }
  });
}
