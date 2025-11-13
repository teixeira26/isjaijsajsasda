import { useEffect, useState } from 'react';

import { setValueInRange } from '#utils/number';

export const usePageInput = ({ minValue = 1, maxValue, currentPage, jump }) => {
  const [value, setValue] = useState(currentPage);

  useEffect(() => {
    if (value) {
      jump(value);
    }
  }, [value]);

  useEffect(() => {
    setValue(currentPage);
  }, [currentPage]);

  const onChange = event => {
    if (!event.target.value) {
      return setValue('');
    }
    return setValue(setValueInRange(parseInt(event.target.value), minValue, maxValue));
  };

  const onBlur = () => setValue(currentPage);

  return { value, onChange, onBlur };
};
