import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { type User } from '@/entities/user/model/schema';
import { registerClientStateResetter } from '@/shared/lib/client-state';

interface UserState {
  user: User | null;
  setUser: (user: User) => void;
  clearUser: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      clearUser: () => set({ user: null }),
    }),
    {
      name: 'sync-user',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

registerClientStateResetter(useUserStore.getState().clearUser);
