'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useUserStore } from '@/entities/user/model/store';
import logoutAction from '@/features/logout/api/logoutAction';
import { toast } from '@/shared/ui/Toast';

export default function useLogout() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearUser = useUserStore((state) => state.clearUser);

  const logout = () => {
    startTransition(async () => {
      const result = await logoutAction();

      if (result.status === 'success') {
        clearUser();
        queryClient.clear();
        router.replace('/login');
      }

      if (result.status === 'error') {
        toast.error(result.error.message);
      }
    });
  };

  return { logout, isPending };
}
