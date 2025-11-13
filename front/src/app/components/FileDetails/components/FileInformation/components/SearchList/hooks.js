import { useState, useEffect, useRef } from 'react';

import { useClickedOutside } from '#hooks/useClickedOutside';

import { filterSectionByName } from './utils';

export const useSearchList = ({ isOpen, onClose, setDisabled, sections }) => {
  const ref = useRef();
  const [searchValue, setSearchValue] = useState('');
  const clickedOutside = useClickedOutside(ref);

  useEffect(() => {
    if (clickedOutside && isOpen) {
      setSearchValue('');
      return onClose?.();
    }
    return setDisabled(false);
  }, [clickedOutside]);

  const [listSections, setListSections] = useState(sections);

  useEffect(() => {
    setListSections(sections);
  }, [sections]);

  useEffect(
    () => setListSections(searchValue ? filterSectionByName(searchValue, sections) : sections),
    [searchValue]
  );

  return {
    ref,
    searchValue,
    setSearchValue,
    listSections
  };
};
