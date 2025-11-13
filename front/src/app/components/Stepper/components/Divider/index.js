import React from 'react';
import cn from 'classnames';
import { bool, string } from 'prop-types';

import styles from './styles.module.scss';

function Divider({ className, done }) {
  return (
    <div
      className={cn(styles.divider, className, {
        [styles.done]: done
      })}
    />
  );
}

Divider.propTypes = {
  className: string,
  done: bool
};

export default Divider;
