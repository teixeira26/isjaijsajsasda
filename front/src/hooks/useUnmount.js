import { useEffect } from 'react';

export const useUnmount = effect => useEffect(() => effect, []);
