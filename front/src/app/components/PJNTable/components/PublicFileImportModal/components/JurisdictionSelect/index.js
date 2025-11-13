import { func, string } from 'prop-types';
import React, { useMemo } from 'react';

import { errorsPropType } from '#propTypes/errors';
import { validationOptions } from '#propTypes/validations';
import Select from '#components/Select';
import { TYPE } from '#components/Select/constants';

import { createJurisdictionOptions } from './utils';

function JurisdictionSelect({ errors, register, name, validation, ...props }) {
  const options = useMemo(createJurisdictionOptions, []);

  return (
    <Select
      {...props}
      name={name}
      error={errors?.[name]?.message}
      register={register(name, validation)}
      type={TYPE.SINGLE_OPTION}
      options={options}
    />
  );
}

JurisdictionSelect.propTypes = {
  defaultValue: string,
  errors: errorsPropType,
  name: string,
  register: func,
  validation: validationOptions
};

export default JurisdictionSelect;
