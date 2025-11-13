import { useState } from 'react';

import { setValueInRange } from '#utils/number';

import { MAX_NUMBER } from './constants';

export const useInputNumber = ({ min = 0, max = MAX_NUMBER, defaultValue }) => {
  const [value, setValue] = useState(defaultValue);

  const limitValue = number => (number ? setValueInRange(parseInt(number), min, max) : '');

  const onChange = e => setValue(limitValue(e.target.value));

  return [value, onChange];
};
