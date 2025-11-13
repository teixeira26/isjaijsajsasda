import { bool, string } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';

function FloatingMessage({ message, containerClassName, rightPosition }) {
  return (
    <div className={cn(styles.absoluteContainer, containerClassName)}>
      <div className={cn(styles.innerContainer, rightPosition ? 'after:right-4/5' : 'after:left-[85%]')}>
        <p className={styles.message}>{message}</p>
      </div>
    </div>
  );
}

FloatingMessage.propTypes = {
  containerClassName: string,
  message: string,
  rightPosition: bool
};

export default FloatingMessage;
