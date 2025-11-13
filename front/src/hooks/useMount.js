import { useEffect } from 'react';

export const useMount = onMount => {
  useEffect(() => {
    const cleanup = onMount();
    return typeof cleanup === 'function' ? cleanup : undefined;
  }, []);
};
