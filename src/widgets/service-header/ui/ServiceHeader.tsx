'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function ServiceHeader() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuButtonLabel = isMobileMenuOpen ? '모바일 메뉴 닫기' : '모바일 메뉴 열기';

  return (
    <header className="border-b bg-card fixed w-full">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2" aria-label="홈으로 이동">
          <span className="font-heading text-xl font-bold tracking-tight bg-linear-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
            Sync
          </span>
        </Link>

        {/* 데스크탑 메뉴 */}
        <nav
          aria-label="메인 메뉴"
          className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex"
        >
          <ul className="flex gap-6 text-sm font-medium text-muted-foreground transition-colors">
            <li>
              <Link href="/" className=" hover:text-foreground">
                홈
              </Link>
            </li>
            <li>
              <Link href="/mypage" className="hover:text-foreground">
                마이페이지
              </Link>
            </li>
          </ul>
        </nav>

        {/* 모바일 메뉴 트리거 버튼 */}
        <button
          type="button"
          aria-label={mobileMenuButtonLabel}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-menu"
          className="inline-flex size-9 items-center justify-center rounded-md border bg-background text-foreground transition-colors hover:bg-muted sm:hidden"
          onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
        >
          {isMobileMenuOpen ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* 모바일 메뉴 */}
      {isMobileMenuOpen && (
        <nav id="mobile-menu" aria-label="모바일 메뉴" className="border-t bg-card sm:hidden">
          <ul
            className="mx-auto flex w-full max-w-6xl flex-col px-5 py-3 text-sm font-medium text-muted-foreground"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <li>
              <Link href="/" className="block rounded-md py-3 hover:text-foreground">
                홈
              </Link>
            </li>
            <li>
              <Link href="/mypage" className="block rounded-md py-3 hover:text-foreground">
                마이페이지
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
