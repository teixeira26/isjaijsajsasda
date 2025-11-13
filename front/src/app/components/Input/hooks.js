import { useEffect, useState } from 'react';

import { useFocus } from '#hooks/useFocus';

import { numberInputValidation } from './utils';

export const useInput = ({
  textArea,
  value,
  register,
  validatesKeyPress,
  error,
  handleChange,
  shouldTrim,
  name,
  type,
  setValue,
  inputLimit,
  resetErrorOnChange
}) => {
  const { onBlur, onChange, ...restRegistration } = register;

  const [inputValue, setInputValue] = useState(value);
  const { focus, isFocused, handleOnBlur, handleOnFocus } = useFocus(name);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const handleKeyPress = event => {
    if ((!!validatesKeyPress && !validatesKeyPress(event)) || numberInputValidation(type, event)) {
      event.preventDefault();
    }
  };

  const onInputChange = event => {
    setInputValue(inputLimit ? event.target.value.slice(0, inputLimit) : event.target.value);
    onChange?.(event);
    handleChange?.(event, setInputValue);
    resetErrorOnChange?.();
  };

  const handleOnBlurInput = handleOnBlur(error, event => {
    const text = shouldTrim ? value?.trim() : inputValue;
    if (setValue) {
      setValue(name, text);
    } else {
      setInputValue(text);
    }

    onBlur?.(event);
  });

  const Component = textArea ? 'textarea' : 'input';

  return {
    Component,
    handleOnBlurInput,
    onInputChange,
    handleKeyPress,
    focus,
    isFocused,
    handleOnFocus,
    restRegistration,
    inputValue
  };
};
