import { arrayOf, bool, func, node, string } from 'prop-types';
import { Controller } from 'react-hook-form';

import { optionPropTypes } from '#propTypes/option';
import CheckboxGroupValues from '#components/CheckboxGroupValue';

function FormCheckboxGroup({
  name,
  options,
  containerClassName,
  disabled,
  handleChange = onChange => onChange,
  rightTooltip,
  disabledClassName,
  disabledLabelClassName,
  tooltipClassName,
  IconComponent,
  control
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <CheckboxGroupValues
          {...field}
          onChange={value => {
            field.onChange(value);
            handleChange(value);
          }}
          disabled={disabled}
          items={options}
          rightTooltip={rightTooltip}
          tooltipClassName={tooltipClassName}
          IconComponent={IconComponent}
          disabledClassName={disabledClassName}
          checkboxClassName="mr-6"
          checkmarkClassName={{ [disabledClassName]: disabled }}
          selectedClassName="!border-primary-300 after:!border-primary-300"
          disabledLabelClassName={disabledLabelClassName}
          valueKey="value"
          className={containerClassName}
        />
      )}
    />
  );
}

FormCheckboxGroup.propTypes = {
  containerClassName: string,
  control: func,
  defaultValue: arrayOf(string),
  disabled: bool,
  disabledClassName: string,
  disabledLabelClassName: string,
  handleChange: func,
  IconComponent: node,
  name: string,
  options: arrayOf(optionPropTypes),
  rightTooltip: bool,
  tooltipClassName: string,
  onChange: func
};

export default FormCheckboxGroup;
