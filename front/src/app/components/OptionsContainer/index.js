import { func, shape, string } from 'prop-types';
import cn from 'classnames';

import { ReactComponent as Close } from '#assets/close.svg';

import styles from './styles.module.scss';

function OptionsContainer({
  title,
  children,
  onClose,
  optionsContainerClassName,
  optionsInnerContainer,
  optionsRef
}) {
  return (
    <div className={cn(styles.container, optionsContainerClassName)} ref={optionsRef}>
      <div className={styles.titleContainer}>
        <p className={styles.optionsTitle}>{title}</p>
        <Close className={styles.icon} onClick={onClose} />
      </div>
      <div className={cn(styles.innerContainer, optionsInnerContainer)}>{children}</div>
    </div>
  );
}

OptionsContainer.propTypes = {
  optionsContainerClassName: string,
  optionsInnerContainer: string,
  optionsRef: shape({}),
  title: string,
  onClose: func
};

OptionsContainer.defaultProps = {
  onClose: () => null
};

export default OptionsContainer;
