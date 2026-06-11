import { ReactNode } from 'react';

import { Header } from '@/widgets/header';

export default function ServiceLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <>
      <Header />
      <main className="flex w-full flex-1 pt-16">{children}</main>
    </>
  );
}
