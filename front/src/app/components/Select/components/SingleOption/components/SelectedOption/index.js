import { func, string, shape } from 'prop-types';
import React from 'react';
import cn from 'classnames';

import styles from '../../styles.module.scss';

function SelectedOption({ selectedValue, placeholder, valueClassName, valueToLabel, error }) {
  return (
    <span
      className={cn(styles.value, valueClassName, {
        [styles.selectPlaceholder]: !selectedValue,
        [styles.errorText]: !!error
      })}>
      {selectedValue ? valueToLabel(selectedValue) : placeholder}
    </span>
  );
}

SelectedOption.propTypes = {
  error: string,
  placeholder: string,
  selectedValue: shape({ label: string, value: string }),
  valueClassName: string,
  valueToLabel: func
};

export default SelectedOption;
