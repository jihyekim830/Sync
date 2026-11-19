'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import deleteAccountAction from '@/features/delete-account/api/deleteAccountAction';
import { resetClientState } from '@/shared/lib/client-state';
import { toast } from '@/shared/ui/Toast';

export default function useDeleteAccount() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const deleteAccount = () => {
    startTransition(async () => {
      const result = await deleteAccountAction();

      if (result.status === 'success') {
        resetClientState();
        router.replace('/login');
      }

      if (result.status === 'error') {
        toast.error(result.error.message);
      }
    });
  };

  return { deleteAccount, isPending };
}
