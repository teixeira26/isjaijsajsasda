import { useState, useEffect, useRef } from 'react';
import { useController } from 'react-hook-form';

import { getError } from '../MappingFormInput/utils';

import { useArray } from '#hooks/useArray';
import { useClickedOutside } from '#hooks/useClickedOutside';
import { isEnterValidation } from '#utils/validations';

import { runValidation } from './validations';

export const useEmailInput = ({ name, defaultValue, setError, clearErrors, control, validation }) => {
  const errorsName = `${name}errors`;
  const [email, setEmail] = useState('');
  const { values, remove, push } = useArray(defaultValue);
  const containerRef = useRef();
  const didClickOutside = useClickedOutside(containerRef);
  const {
    field,
    formState: { errors }
  } = useController({
    name,
    control,
    rules: validation
  });

  useEffect(() => {
    field.onChange(values);
  }, [values]);

  useEffect(() => {
    if (!email) {
      clearErrors(errorsName);
    }
  }, [email]);

  const onChange = event => setEmail(event.target.value);

  const submitValues = () => {
    if (!email) {
      return;
    }
    const failedValidation = runValidation(values, email);
    if (failedValidation) {
      setError(errorsName, failedValidation.error);
      return;
    }
    clearErrors(errorsName);
    push(email.toLowerCase());
    setEmail('');
  };

  const onKeyPress = event => {
    if (isEnterValidation(event)) {
      event.preventDefault();
      submitValues();
    }
  };

  useEffect(() => {
    if (didClickOutside) {
      submitValues();
    }
  }, [didClickOutside]);

  return {
    email,
    emails: field.value,
    onClick: submitValues,
    onChange,
    onSubmit: submitValues,
    onKeyPress,
    remove,
    inputRef: field.ref,
    containerRef,
    error: getError(errors, errorsName) || getError(errors, name)
  };
};
