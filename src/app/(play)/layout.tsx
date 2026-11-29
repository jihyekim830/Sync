import { ReactNode } from 'react';

import { PlayHeader } from '@/widgets/play-header';

export default function PlayLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <>
      <PlayHeader />
      <main className="flex min-h-0 flex-1 overflow-hidden">{children}</main>
    </>
  );
}
