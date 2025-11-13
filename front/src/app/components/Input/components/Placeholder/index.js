import React from 'react';
import cn from 'classnames';
import { bool, string } from 'prop-types';

import styles from '../../styles.module.scss';

function Placeholder({ className, focused, value, textArea, placeholder }) {
  return (
    <span
      className={cn(styles.placeholder, className, {
        [styles.defaultTop]: !className,
        [styles.focused]: focused || !!value,
        [styles.filled]: !focused && !!value,
        [styles.area]: textArea
      })}>
      {placeholder}
    </span>
  );
}

Placeholder.propTypes = {
  className: string,
  focused: bool,
  placeholder: string,
  textArea: bool,
  value: bool
};

export default Placeholder;
