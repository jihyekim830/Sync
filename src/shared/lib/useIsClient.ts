'use client';

import { useEffect, useState } from 'react';

/**
 * 컴포넌트가 브라우저(클라이언트) 환경에 마운트되었는지 여부를 반환합니다.
 * React 공식 문서의 Two-pass rendering 패턴을 따릅니다.
 * @see https://react.dev/reference/react-dom/client/hydrateRoot#handling-different-client-and-server-content
 */
export default function useIsClient(): boolean {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsClient(true);
  }, []);

  return isClient;
}
