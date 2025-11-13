import { useEffect } from 'react';

import { useModal } from './useModal';

export const useOnModalOpen = (modal, action) => {
  const { isOpen } = useModal(modal);
  useEffect(() => {
    if (isOpen) {
      action();
    }
  }, [isOpen]);
};
