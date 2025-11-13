import { bool, func, string } from 'prop-types';
import React from 'react';
import cn from 'classnames';

import styles from './styles.module.scss';

function ToggleSwitch({ name, isChecked, onChange, disabled, disabledClassName }) {
  return (
    <div className={styles.container}>
      <input type="checkbox" name={name} className={styles.checkbox} checked={isChecked} />
      <span
        className={cn(
          styles.slider,
          { [disabledClassName]: disabled },
          isChecked && (disabled ? 'bg-neutral-300' : 'bg-primary-300')
        )}
        onClick={disabled ? null : onChange}
      />
    </div>
  );
}

ToggleSwitch.defaultProps = {
  disabled: false
};

ToggleSwitch.propTypes = {
  disabled: bool,
  disabledClassName: string,
  isChecked: bool,
  name: string,
  onChange: func
};

export default ToggleSwitch;
