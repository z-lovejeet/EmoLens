import { useSyncExternalStore } from 'react';

const QUERY = '(min-width: 48rem)';
const watch = (run: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', run);
  return () => mq.removeEventListener('change', run);
};

/** True from tablet width up. The server assumes wide. */
export const useWide = () => useSyncExternalStore(watch, () => window.matchMedia(QUERY).matches, () => true);
