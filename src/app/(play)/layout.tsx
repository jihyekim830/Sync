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
      <main className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">{children}</main>
    </>
  );
}
