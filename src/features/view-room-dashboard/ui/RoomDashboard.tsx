'use client';

import { Crown, UsersRound } from 'lucide-react';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { QueryErrorResetBoundary } from '@tanstack/react-query';

import useRoom from '@/entities/room/api/useRoom';
import { useRoomMembers } from '@/entities/room-member/api/useRoomMembers';
import useRoomMemberSubscription from '@/entities/room-member/api/useRoomMemberSubscription';
import { useUserStore } from '@/entities/user/model/store';
import getRoomMemberList from '@/features/view-room-dashboard/model/getRoomMemberList';
import useIsClient from '@/shared/lib/useIsClient';
import { cn } from '@/shared/lib/utils';
import { Avatar } from '@/shared/ui/Avatar';
import ErrorFallback from '@/shared/ui/ErrorFallback';

interface RoomDashboardProps {
  roomId: string;
}

export default function RoomDashboard({ roomId }: RoomDashboardProps) {
  // SSR 시 참여자 목록을 조회할 때 발생하는 URL 관련 오류를 피하기 위해
  // SSR 시 스켈레톤을 내려주고, 클라이언트에서 Hydration 완료 후 참여자 목록을 렌더링합니다.
  // API를 Next.js의 API Route로 구현해서 발생하는 문제로, 별도의 백엔드 서버가 구축되면 제거 가능합니다.
  const isClient = useIsClient();

  return (
    <div className="grid w-full gap-4">
      <section aria-label="참여자 목록" className="rounded-lg border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <UsersRound className="size-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold">참여자 목록</h2>
        </div>

        {!isClient ? (
          <RoomMemberListSkeleton />
        ) : (
          <QueryErrorResetBoundary>
            {({ reset }) => (
              <ErrorBoundary
                fallbackRender={(props) => (
                  <div role="alert" className="flex h-72 items-center justify-center">
                    <ErrorFallback {...props} title="참여자 목록을 불러오지 못했습니다." />
                  </div>
                )}
                onReset={reset}
              >
                <Suspense fallback={<RoomMemberListSkeleton />}>
                  <RoomMemberListContent roomId={roomId} />
                </Suspense>
              </ErrorBoundary>
            )}
          </QueryErrorResetBoundary>
        )}
      </section>
    </div>
  );
}

function RoomMemberListSkeleton() {
  return (
    <div
      data-testid="member-list-skeleton"
      className="grid h-72 content-start gap-2 overflow-hidden pr-1"
    >
      <div className="h-9 rounded-md bg-muted animate-pulse" />
      <div className="h-9 rounded-md bg-muted/70 animate-pulse" />
      <div className="h-9 rounded-md bg-muted/50 animate-pulse" />
      <div className="h-9 rounded-md bg-muted/30 animate-pulse" />
      <div className="h-9 rounded-md bg-muted/20 animate-pulse" />
      <div className="h-9 rounded-md bg-muted/10 animate-pulse" />
    </div>
  );
}

function RoomMemberListContent({ roomId }: RoomDashboardProps) {
  const currentUser = useUserStore((state) => state.user);
  const { data: room } = useRoom({ roomId });
  const { data: members } = useRoomMembers({ roomId });
  const { onlineMembers, channelStatus } = useRoomMemberSubscription({
    roomId,
    user: currentUser,
  });

  if (!currentUser || channelStatus === 'IDLE') {
    return <RoomMemberListSkeleton />;
  }

  const roomMemberList = getRoomMemberList({
    members,
    onlineMembers,
    currentUserId: currentUser.id,
  });

  if (roomMemberList.length === 0) {
    return (
      <div role="status" className="flex h-72 items-center justify-center text-center">
        <p className="text-xs text-muted-foreground">참여자가 없습니다.</p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      aria-label="참여자 목록"
      className="h-72 overflow-y-auto pr-1 rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      <ul role="list" className="grid gap-2">
        {roomMemberList.map((member) => {
          const isOnline = member.isMe || member.status === 'ONLINE';
          const isHost = room?.hostId === member.userId;

          return (
            <li
              key={member.userId}
              aria-label={member.user.nickname}
              aria-current={member.isMe ? 'true' : undefined}
              data-status={isOnline ? 'online' : 'offline'}
              className="flex items-center gap-2 rounded-md p-1.5 transition-colors hover:bg-muted/50"
            >
              <div className="relative shrink-0">
                <Avatar src={member.user.profileImg} alt="" size="sm" />
                <span
                  className={cn(
                    'absolute -bottom-0.5 -right-0.5 size-2 rounded-full ring-2 ring-card',
                    {
                      'bg-emerald-500': isOnline,
                      'bg-zinc-300 dark:bg-zinc-600': !isOnline,
                    },
                  )}
                  aria-hidden="true"
                />
                <span className="sr-only">{isOnline ? '온라인' : '오프라인'}</span>
              </div>
              <span className="text-sm font-medium truncate" title={member.user.nickname}>
                {member.user.nickname}
              </span>
              {member.isMe && (
                <span
                  className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground"
                  aria-hidden="true"
                >
                  나
                </span>
              )}
              {isHost && (
                <>
                  <Crown
                    className="ml-auto size-3.5 shrink-0 fill-primary text-primary"
                    aria-hidden="true"
                  />
                  <span className="sr-only">방장</span>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
