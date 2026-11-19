import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { ReactNode } from 'react';

import Providers from '@/app/providers';
import { cn } from '@/shared/lib/utils';
import { Toast } from '@/shared/ui/Toast';

import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Sync | 실시간 채팅 플랫폼',
    template: '%s | Sync',
  },
  description: '함께 대화하며 연결되는 공간, Sync입니다.',
};

const suite = localFont({
  src: '../../public/fonts/suite-variable.woff2',
  variable: '--font-suite',
});

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="ko" className={cn('h-full', 'antialiased', suite.variable)}>
      <body className="flex h-full flex-col bg-background selection:bg-primary/80">
        <Providers>{children}</Providers>
        <Toast />
      </body>
    </html>
  );
}
