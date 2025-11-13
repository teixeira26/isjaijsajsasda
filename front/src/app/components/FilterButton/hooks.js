import { useDebugValue } from 'react';

import { useObject } from '#components/Table/hooks';
import { omitKeys } from '#utils/object';

import { getDefaultValue } from './utils';

export const useFilter = options => {
  const { values, update } = useObject(getDefaultValue(options));
  useDebugValue(values);

  const removeValue = (field, valueId) =>
    update(field, prevValue => ({
      ...prevValue,
      values: omitKeys(prevValue.values, [valueId])
    }));

  const addValue = (field, { id, ...value }) =>
    update(field, prevValue => ({
      ...prevValue,
      values: {
        ...prevValue.values,
        [id]: value
      }
    }));

  const getValue = (field, valueId) => values[field]?.values?.[valueId];

  const isChecked = (field, valueId) => !!getValue(field, valueId);

  const onSelect = ({ condition, field, label, value }) =>
    condition ? removeValue(field, label) : addValue(field, value);

  return {
    values,
    addValue,
    removeValue,
    isChecked,
    getValue,
    onSelect
  };
};
