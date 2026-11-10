'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import logoutAction from '@/features/logout/api/logoutAction';
import clearClientState from '@/features/logout/model/clearClientState';
import { toast } from '@/shared/ui/Toast';

export default function useLogout() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const logout = () => {
    startTransition(async () => {
      const result = await logoutAction();

      if (result.status === 'success') {
        clearClientState();
        router.replace('/login');
      }

      if (result.status === 'error') {
        toast.error(result.error.message);
      }
    });
  };

  return { logout, isPending };
}
