import { bool, elementType, func, shape, string } from 'prop-types';
import { useMemo } from 'react';

import { getError } from '#components/MappingFormInput/utils';

function InputWrapper({
  Component,
  name,
  modifySetValue,
  register,
  onChange,
  onBlur,
  watch,
  setValue,
  validation,
  formState,
  trigger,
  ...inputProps
}) {
  const {
    onChange: onChangeHookForm,
    onBlur: onBlurHookForm,
    ref
  } = useMemo(() => register(name, validation), []);

  const handleOnChange = e => {
    onChange?.(e);
    onChangeHookForm?.(e);
  };

  const handleOnBlur = e => {
    onBlur?.(e);
    onBlurHookForm?.(e);
  };

  const customSetValue = async value => {
    setValue(name, value);
    await trigger(name);
  };

  return (
    <Component
      name={name}
      value={watch(name)}
      onChange={handleOnChange}
      onBlur={handleOnBlur}
      inputRef={ref}
      setValue={modifySetValue ? customSetValue : setValue}
      watch={watch}
      error={getError(formState?.errors, name)}
      {...inputProps}
    />
  );
}

InputWrapper.propTypes = {
  Component: elementType,
  formState: shape({}),
  modifySetValue: bool,
  name: string,
  register: func,
  setValue: func,
  trigger: func,
  validation: shape({}),
  watch: func,
  onBlur: func,
  onChange: func
};

InputWrapper.defaultProps = {
  modifySetValue: false
};

export default InputWrapper;
