import { func, shape, string } from 'prop-types';
import React from 'react';
import { useWatch } from 'react-hook-form';

import DefaultFormInput from '#components/DefaultFormInput';

import styles from './styles.module.scss';
import { getError } from './utils';

function MappingFormInput({
  name,
  validation,
  register,
  control,
  getValues,
  labelClassName,
  formState,
  ...props
}) {
  const value = useWatch({ control, name }) || getValues?.(name);

  return (
    <DefaultFormInput
      name={name}
      value={value}
      error={getError(formState?.errors, name)}
      register={register?.(name, validation)}
      labelClassName={labelClassName || styles.label}
      formState={formState}
      {...props}
    />
  );
}

MappingFormInput.propTypes = {
  control: shape({}),
  formState: shape({}),
  getValues: func,
  labelClassName: string,
  name: string,
  register: func,
  validation: shape({})
};

export default MappingFormInput;
