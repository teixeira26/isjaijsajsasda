import { func, shape, string } from 'prop-types';
import React, { useEffect, useMemo } from 'react';

import Select from '../Select';
import { TYPE } from '../Select/constants';

import { LOCATION_TYPE } from './constants';
import { createLocationOptions } from './utils';

function LocationSelect({
  watch,
  errors,
  register,
  name,
  validation,
  type = LOCATION_TYPE,
  countryCode,
  ...props
}) {
  const options = useMemo(() => createLocationOptions[type](countryCode), [countryCode]);

  useEffect(() => {
    register(name, validation);
  }, []);

  return (
    <Select
      {...props}
      name={name}
      defaultValue={watch(name)}
      error={errors?.[name]?.message}
      value={watch(name)}
      type={TYPE.SINGLE_OPTION}
      options={options}
    />
  );
}

LocationSelect.propTypes = {
  countryCode: string,
  defaultValue: string,
  errors: shape,
  name: string,
  register: func,
  type: string,
  validation: shape,
  watch: func
};

export default LocationSelect;
