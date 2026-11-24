'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import logoutAction from '@/features/logout/api/logoutAction';
import { executeAction } from '@/shared/lib/action';
import { resetClientState } from '@/shared/lib/client-state';
import { toast } from '@/shared/ui/Toast';

export default function useLogout() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const logout = () => {
    startTransition(async () => {
      const result = await executeAction(() => logoutAction());

      if (result.status === 'success') {
        resetClientState();
        router.replace('/login');
      }

      if (result.status === 'error') {
        toast.error(result.error.message);
      }
    });
  };

  return { logout, isPending };
}
