import { useEffect, useRef } from 'react';

import { useClickedOutside } from '#hooks/useClickedOutside';

import { useToggle } from './useToggle';

export const useDropDown = (defaultValue = false) => {
  const [isOpen, setIsOpen] = useToggle(defaultValue);
  const dropDownRef = useRef();
  const clickedOutsideOptions = useClickedOutside(dropDownRef);

  useEffect(() => {
    if (clickedOutsideOptions && isOpen) {
      setIsOpen();
    }
  }, [clickedOutsideOptions, isOpen]);

  return {
    isOpen,
    handleOpen: setIsOpen,
    dropDownRef
  };
};
