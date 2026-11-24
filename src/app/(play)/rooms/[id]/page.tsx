import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  dehydrate,
  HydrationBoundary,
  type InfiniteData,
  infiniteQueryOptions,
  QueryClient,
  queryOptions,
} from '@tanstack/react-query';

import { messageKeys } from '@/entities/message/api/query-keys';
import { getMessages } from '@/entities/message/api/service.server';
import { type MessagesSelectByRoomIdResult } from '@/entities/message/model/schema';
import { selectRoomById } from '@/entities/room/api/db-queries';
import { selectRoomMemberByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import { getRoomMembers, verifyRoomMember } from '@/entities/room-member/api/service.server';
import { type RoomMembersSelectByRoomIdResult } from '@/entities/room-member/model/schema';
import { MessageComposer } from '@/features/send-room-message';
import { RoomDashboard } from '@/features/view-room-dashboard';
import { RoomMessageList } from '@/features/view-room-message-list';
import { AppError } from '@/shared/model/error';

interface RoomPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const { id: roomId } = await params;
  const { data: room } = await selectRoomById(roomId);

  return {
    title: { absolute: room?.name ?? '채팅방' },
    description: '채팅방에서 대화를 나눠보세요.',
  };
}

export default async function Room({ params }: RoomPageProps) {
  const { id: roomId } = await params;

  const verificationResult = await verifyRoomMember(roomId);
  if (!verificationResult.verified) {
    redirect(verificationResult.redirectUrl);
  }
  const { user } = verificationResult;

  const { data: member, error: memberError } = await selectRoomMemberByRoomIdAndUserId({
    room_id: roomId,
    user_id: user.id,
  });
  if (memberError) {
    redirect('/dashboard');
  }

  const queryClient = new QueryClient();
  await Promise.allSettled([
    queryClient.prefetchInfiniteQuery(getMessageQueryOptions(roomId, member.joined_at)),
    queryClient.prefetchQuery(getRoomMemberQueryOptions(roomId)),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <section
          aria-label="중앙 채팅 영역"
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <RoomMessageList key={roomId} roomId={roomId} />
          <MessageComposer roomId={roomId} />
        </section>

        <aside
          aria-label="채팅방 사이드바"
          className="hidden min-w-90 w-90 shrink-0 overflow-x-hidden overflow-y-auto border-l bg-sidebar p-4 text-sidebar-foreground sm:block"
        >
          <RoomDashboard roomId={roomId} />
        </aside>
      </div>
    </HydrationBoundary>
  );
}

function getMessageQueryOptions(roomId: string, joinedAt: Date) {
  type PageParam = string | undefined;

  return infiniteQueryOptions<
    MessagesSelectByRoomIdResult,
    AppError,
    InfiniteData<MessagesSelectByRoomIdResult, PageParam>,
    ReturnType<typeof messageKeys.list>,
    PageParam
  >({
    queryKey: messageKeys.list(roomId),
    queryFn: () => getMessages(roomId, joinedAt),
    initialPageParam: undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

function getRoomMemberQueryOptions(roomId: string) {
  return queryOptions<
    RoomMembersSelectByRoomIdResult,
    AppError,
    RoomMembersSelectByRoomIdResult,
    ReturnType<typeof roomMemberKeys.list>
  >({
    queryKey: roomMemberKeys.list(roomId),
    queryFn: () => getRoomMembers(roomId),
  });
}
