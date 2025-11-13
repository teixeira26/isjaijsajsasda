import { string } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';

const Error = ({ message, className, textClassName, label }) => {
  const value = message || label;
  return (
    <div
      className={cn(styles.errorContainer, className, {
        [styles.withError]: !!value
      })}>
      <span className={cn(message ? styles.errorText : styles.labelText, textClassName)}>{value}</span>
    </div>
  );
};

Error.propTypes = {
  className: string,
  label: string,
  message: string,
  textClassName: string
};

export default Error;
