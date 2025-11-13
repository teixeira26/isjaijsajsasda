import { useMemo } from 'react';

import { findOptionByValue } from '#models/select';

export const useRadioGroupForm = ({ name, onChange, options, formProps }) => {
  const { register, setValue, getValues, clearErrors } = formProps;

  const onCheckChange = option => {
    setValue(name, option?.value);
    clearErrors(name);
    onChange?.(formProps);
  };

  const defaultOption = useMemo(() => findOptionByValue(options, getValues(name)), []);

  return {
    onCheckChange,
    defaultOption,
    register
  };
};
