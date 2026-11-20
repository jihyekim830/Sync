'use client';

import {
  Check,
  ClipboardCopy,
  DoorOpen,
  Ellipsis,
  ListChecks,
  Menu,
  Play,
  Plus,
} from 'lucide-react';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import useRoom from '@/entities/room/api/useRoom';
import { LeaveRoomModal } from '@/features/leave-room';
import { RoomDashboard } from '@/features/view-room-dashboard';
import useClipboard from '@/shared/lib/useClipboard';
import { Button } from '@/shared/ui/Button';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/shared/ui/Popover';
import { Sheet } from '@/shared/ui/Sheet';
import Skeleton from '@/shared/ui/Skeleton';
import { toast } from '@/shared/ui/Toast';

const DESKTOP_MEDIA_QUERY = '(min-width: 640px)';
const COPY_FEEDBACK_DURATION = 2000;

export default function PlayHeader() {
  const params = useParams<{ id: string }>();
  const roomId = params?.id ?? '';
  const { data: room, isPending: isRoomPending } = useRoom({ roomId });
  const { isCopied, copy } = useClipboard({
    timeout: COPY_FEEDBACK_DURATION,
    onSuccess: () => toast.success('초대 코드가 복사되었습니다.'),
    onError: () => toast.error('초대 코드 복사에 실패했습니다.'),
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLeaveRoomModalOpen, setIsLeaveRoomModalOpen] = useState(false);

  const handleCopyInviteCode = () => {
    if (!room?.inviteCode) {
      return;
    }

    copy(room.inviteCode);
  };

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQueryList = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const handleMediaChange = (event: MediaQueryListEvent | MediaQueryList) => {
      if (!event.matches) {
        return;
      }

      setIsMobileSidebarOpen(false);
      setIsMobileMenuOpen(false);
    };

    handleMediaChange(mediaQueryList);
    mediaQueryList.addEventListener('change', handleMediaChange);

    return () => {
      mediaQueryList.removeEventListener('change', handleMediaChange);
    };
  }, []);

  return (
    <header className="min-h-16 border-b bg-card px-4 py-3 md:px-6">
      <div className="relative flex items-center gap-2">
        {/* 모바일 사이드바 */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="px-2 sm:hidden"
          aria-label="참여자 목록 열기"
          aria-haspopup="dialog"
          aria-expanded={isMobileSidebarOpen}
          onClick={() => setIsMobileSidebarOpen(true)}
        >
          <Menu className="size-4" aria-hidden="true" />
        </Button>
        <Sheet
          open={isMobileSidebarOpen}
          onOpenChange={setIsMobileSidebarOpen}
          title="참여자 목록"
          srDescription="참여자 목록을 확인하는 사이드바입니다."
          side="right"
          size="sm"
          contentClassName="sm:hidden"
        >
          <RoomDashboard roomId={roomId} />
        </Sheet>

        {isRoomPending ? (
          <div className="flex min-w-0 flex-1 justify-center px-1 sm:justify-start">
            <Skeleton data-testid="room-name-skeleton" className="h-7 w-36 sm:h-8 sm:w-48" />
          </div>
        ) : (
          <h1 className="min-w-0 flex-1 truncate px-1 text-center font-heading text-lg font-semibold sm:text-left sm:text-xl md:text-2xl">
            {room?.name ?? '채팅방'}
          </h1>
        )}

        {/* 메뉴 */}
        <div className="flex shrink-0 items-center gap-2 sm:flex-row-reverse">
          {/* 퇴장 기능 */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="px-2 sm:px-3"
            aria-label="채팅방 퇴장"
            onClick={() => setIsLeaveRoomModalOpen(true)}
          >
            <DoorOpen className="size-4" aria-hidden="true" />
          </Button>
          <LeaveRoomModal
            roomId={roomId}
            open={isLeaveRoomModalOpen}
            onOpenChange={setIsLeaveRoomModalOpen}
          />

          {/* 모바일 기타 기능 */}
          <Popover open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="px-2 sm:hidden"
                aria-label="더보기 메뉴 열기"
              >
                <Ellipsis className="size-4" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="grid w-48 gap-2 p-2 sm:hidden">
              <PopoverClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyInviteCode}
                  disabled={!room?.inviteCode}
                >
                  {isCopied ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : (
                    <ClipboardCopy className="size-4" aria-hidden="true" />
                  )}
                  <span>초대 코드 복사</span>
                </Button>
              </PopoverClose>
              <div className="relative grid gap-2">
                <Button type="button" variant="primary" size="sm" disabled>
                  <Play className="size-4" aria-hidden="true" />
                  퀴즈 시작
                </Button>
                <Button type="button" variant="secondary" size="sm" disabled>
                  <ListChecks className="size-4" aria-hidden="true" />
                  퀴즈 목록 보기
                </Button>
                <Button type="button" variant="secondary" size="sm" disabled>
                  <Plus className="size-4" aria-hidden="true" />
                  퀴즈 만들기
                </Button>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center rounded-md bg-muted/75 backdrop-blur-[1px]"
                >
                  <span className="rounded-full bg-background/90 px-2.5 py-0.5 text-xs font-medium text-muted-foreground shadow-xs">
                    준비 중
                  </span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* 데스크탑 기타 기능 */}
          <div className="hidden flex-wrap flex-row-reverse items-center justify-end gap-2 sm:flex">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={isCopied ? '초대 코드 복사 완료' : '초대 코드 복사'}
              onClick={handleCopyInviteCode}
              disabled={!room?.inviteCode}
            >
              {isCopied ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <ClipboardCopy className="size-4" aria-hidden="true" />
              )}
            </Button>
            <div className="relative flex flex-wrap flex-row-reverse items-center gap-2">
              <Button type="button" variant="primary" size="sm" disabled>
                <Play className="size-4" aria-hidden="true" />
                퀴즈 시작
              </Button>
              <Button type="button" variant="secondary" size="sm" disabled>
                <ListChecks className="size-4" aria-hidden="true" />
                퀴즈 목록 보기
              </Button>
              <Button type="button" variant="secondary" size="sm" disabled>
                <Plus className="size-4" aria-hidden="true" />
                퀴즈 만들기
              </Button>
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center rounded-md bg-muted/75 backdrop-blur-[1px]"
              >
                <span className="rounded-full bg-background/90 px-2.5 py-0.5 text-xs font-medium text-muted-foreground shadow-xs">
                  준비 중
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
