import { getQueryClient } from '@/shared/lib/tanstack-query/client';

type ClientStateResetter = () => void;

const clientStateResetters = new Set<ClientStateResetter>();

export function registerClientStateResetter(resetter: ClientStateResetter) {
  clientStateResetters.add(resetter);

  return () => clientStateResetters.delete(resetter);
}

export function resetClientState() {
  clientStateResetters.forEach((resetter) => resetter());
  getQueryClient().clear();
}
