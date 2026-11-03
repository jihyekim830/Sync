'use client';

import { UsersRound } from 'lucide-react';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { QueryErrorResetBoundary } from '@tanstack/react-query';

import { useRoomMembers } from '@/entities/room-member/api/useRoomMembers';
import useIsClient from '@/shared/lib/useIsClient';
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
  const { data: members } = useRoomMembers({ roomId });

  if (members.length === 0) {
    return (
      <div role="status" className="flex h-72 items-center justify-center text-center">
        <p className="text-xs text-muted-foreground">참여자가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="h-72 overflow-y-auto pr-1">
      <ul className="grid gap-2">
        {members.map((member) => (
          <li
            key={member.userId}
            className="flex items-center gap-2 rounded-md p-1.5 transition-colors hover:bg-muted/50"
          >
            <Avatar src={member.user.profileImg} alt={member.user.nickname} size="sm" />
            <span className="text-sm font-medium truncate">{member.user.nickname}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
