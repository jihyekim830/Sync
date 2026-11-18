'use client';

import { ChevronDown, LogOut, Menu, UserX, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useUserStore } from '@/entities/user/model/store';
import { DeleteAccountModal } from '@/features/delete-account';
import { useLogout } from '@/features/logout';
import { Avatar } from '@/shared/ui/Avatar';
import { Button } from '@/shared/ui/Button';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/shared/ui/Popover';

const DESKTOP_MEDIA_QUERY = '(min-width: 640px)';

export default function ServiceHeader() {
  const user = useUserStore((state) => state.user);
  const { logout, isPending } = useLogout();
  const [isDesktopMenuOpen, setIsDesktopMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQueryList = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const handleViewportChange = (event: MediaQueryListEvent | MediaQueryList) => {
      if (event.matches) {
        setIsMobileMenuOpen(false);
      } else {
        setIsDesktopMenuOpen(false);
      }
    };

    handleViewportChange(mediaQueryList);
    mediaQueryList.addEventListener('change', handleViewportChange);

    return () => {
      mediaQueryList.removeEventListener('change', handleViewportChange);
    };
  }, []);

  return (
    <header className="fixed z-40 w-full border-b bg-card">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
        <Link href="/dashboard" className="flex items-center gap-2" aria-label="대시보드로 이동">
          <span className="bg-linear-to-r from-foreground to-foreground/80 bg-clip-text font-heading text-xl font-bold tracking-tight text-transparent">
            Sync
          </span>
        </Link>

        {/* 데스크탑 유저 메뉴 */}
        <div className="hidden items-center sm:flex">
          <Popover open={isDesktopMenuOpen} onOpenChange={setIsDesktopMenuOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="h-auto rounded-full py-1 pl-1 pr-2 gap-2 text-foreground font-medium"
                aria-label="사용자 메뉴 열기"
              >
                <Avatar
                  src={user?.profileImg}
                  alt={user?.nickname ? `${user.nickname} 프로필` : '사용자 프로필'}
                  size="sm"
                />
                <span className="max-w-28 truncate">{user?.nickname ?? '사용자'}</span>
                <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-56 p-3">
              <div className="flex items-center gap-3 pb-3">
                <Avatar
                  src={user?.profileImg}
                  alt={user?.nickname ? `${user.nickname} 프로필` : '사용자 프로필'}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {user?.nickname ?? '사용자'}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{user?.email ?? ''}</p>
                </div>
              </div>

              <div className="my-1 border-t border-border" />

              <div className="grid gap-1 pt-1">
                <PopoverClose asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start gap-2 px-2 py-1.5 text-sm font-normal text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={logout}
                    disabled={isPending}
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    <span>로그아웃</span>
                  </Button>
                </PopoverClose>
                <PopoverClose asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start gap-2 px-2 py-1.5 text-sm font-normal text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setIsDeleteAccountModalOpen(true)}
                  >
                    <UserX className="size-4" aria-hidden="true" />
                    <span>회원탈퇴</span>
                  </Button>
                </PopoverClose>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* 모바일 메뉴 트리거 버튼 */}
        <Button
          type="button"
          variant="ghost"
          aria-label={isMobileMenuOpen ? '모바일 메뉴 닫기' : '모바일 메뉴 열기'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-menu"
          className="size-9 border bg-background p-0 text-foreground hover:bg-muted sm:hidden"
          onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
        >
          {isMobileMenuOpen ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </Button>
      </div>

      {/* 모바일 메뉴 */}
      {isMobileMenuOpen && (
        <nav id="mobile-menu" aria-label="모바일 메뉴" className="border-t bg-card sm:hidden">
          <div className="mx-auto flex w-full max-w-6xl flex-col p-5">
            <div className="flex flex-col items-center gap-2 pb-4 text-center">
              <Avatar
                src={user?.profileImg}
                alt={user?.nickname ? `${user.nickname} 프로필` : '사용자 프로필'}
                size="lg"
              />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-foreground">
                  {user?.nickname ?? '사용자'}
                </p>
                <p className="truncate text-xs text-muted-foreground">{user?.email ?? ''}</p>
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <ul
                className="flex flex-col gap-1 text-base font-medium"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <li>
                  <Link
                    href="/dashboard"
                    className="flex items-center justify-center rounded-md py-3 text-foreground transition-colors hover:bg-muted"
                  >
                    홈
                  </Link>
                </li>
                <li>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-center rounded-md py-3 text-base font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={logout}
                    disabled={isPending}
                  >
                    로그아웃
                  </Button>
                </li>
                <li>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-center rounded-md py-3 text-base font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setIsDeleteAccountModalOpen(true)}
                  >
                    회원탈퇴
                  </Button>
                </li>
              </ul>
            </div>
          </div>
        </nav>
      )}

      <DeleteAccountModal
        open={isDeleteAccountModalOpen}
        onOpenChange={setIsDeleteAccountModalOpen}
      />
    </header>
  );
}
