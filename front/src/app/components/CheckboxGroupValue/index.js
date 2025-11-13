import { forwardRef, useCallback } from 'react';
import { func, arrayOf, string } from 'prop-types';

import CheckboxGroup from '#components/CheckboxGroup';

function CheckboxGroupValuesWithRef({ onChange, value, valueKey, ...props }, forwardedRef) {
  const getValue = useCallback(item => item[valueKey], [valueKey]);

  return (
    <CheckboxGroup ref={forwardedRef} getValue={getValue} onChange={onChange} value={value} {...props} />
  );
}

CheckboxGroupValuesWithRef.propTypes = {
  value: arrayOf(string),
  valueKey: string,
  onChange: func
};

const CheckboxGroupValues = forwardRef(CheckboxGroupValuesWithRef);

export default CheckboxGroupValues;
