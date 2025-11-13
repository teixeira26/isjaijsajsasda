import { arrayOf, bool, func, shape, string } from 'prop-types';
import React, { useState } from 'react';

import RadioButton from './components/RadioButton';

function RadioGroup({
  defaultOption,
  options,
  className,
  onChange,
  labelClassName,
  radioClassName,
  checkmarkSelectedClassName,
  error
}) {
  const [checkedOp, setCheckedOp] = useState(defaultOption.value);

  const handleChange = option => {
    setCheckedOp(option.value);
    onChange?.(option);
  };

  const isChecked = value => checkedOp === value;

  return (
    <div className={className}>
      {options.map(({ value, label, ComponentWhenChecked, ...optionProps }, index) => (
        <div key={value}>
          <RadioButton
            checked={checkedOp === value}
            label={label}
            onClick={() => handleChange(options[index])}
            labelClassName={labelClassName}
            radioClassName={radioClassName}
            error={error}
            checkmarkSelectedClassName={checkmarkSelectedClassName}
            {...optionProps}>
            {ComponentWhenChecked && isChecked(value) && <ComponentWhenChecked />}
          </RadioButton>
        </div>
      ))}
    </div>
  );
}

RadioGroup.propTypes = {
  options: arrayOf(shape({ label: string, value: string })).isRequired,
  checkmarkSelectedClassName: string,
  className: string,
  defaultOption: shape({ value: string, label: string }),
  error: bool,
  labelClassName: string,
  radioClassName: string,
  onChange: func
};

RadioGroup.defaultProps = {
  defaultOption: '',
  error: false
};

export default RadioGroup;
