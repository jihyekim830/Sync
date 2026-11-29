import { ReactNode } from 'react';

import { ServiceHeader } from '@/widgets/service-header';

export default function ServiceLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <>
      <ServiceHeader />
      <main className="flex w-full flex-1 pt-16">{children}</main>
    </>
  );
}
