import { copyToClipboard } from '#utils/clipboard';

import { useToggle } from './useToggle';

export const useIsCopying = (fieldToCopy, timeoutTime = 2000) => {
  const [isCopying, setIsCopying] = useToggle();

  const copyField = () => {
    setIsCopying();
    copyToClipboard(fieldToCopy);
    setTimeout(() => setIsCopying(), timeoutTime);
  };

  return [isCopying, copyField];
};
