import i18next from 'i18next';
import { bool, element, shape, string } from 'prop-types';
import React from 'react';
import { Controller } from 'react-hook-form';

const FieldController = ({ id, component: Component, rules, control, required, ...props }) => (
  <Controller
    key={id}
    name={id}
    control={control}
    rules={{
      ...rules,
      ...(required && { required: i18next.t('Forms:requiredField', { field: i18next.t(`Fields:${id}`) }) })
    }}
    render={({ field: { onChange, value, name }, formState: { errors } }) => (
      <Component
        onChange={onChange}
        name={name}
        value={value}
        error={errors[id]?.message}
        key={id}
        control={control}
        {...props}
      />
    )}
  />
);

FieldController.propTypes = {
  component: element,
  control: shape,
  id: string,
  required: bool,
  rules: shape
};
export default FieldController;
