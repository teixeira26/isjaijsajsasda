import { func, node, string } from 'prop-types';
import cn from 'classnames';

import styles from '../../styles.module.scss';

function PJNLoginState({
  contentContainerClass,
  message,
  messageClass,
  icon,
  iconClass,
  buttonClass,
  buttonLabel,
  onClick
}) {
  return (
    <div className={cn(contentContainerClass || styles.contentContainer)}>
      <div className={iconClass || styles.icon}>{icon}</div>
      <div className={messageClass || styles.modalText}>{message}</div>
      {buttonLabel && (
        <button className={buttonClass || styles.button} type="button" onClick={onClick}>
          {buttonLabel}
        </button>
      )}
    </div>
  );
}

PJNLoginState.propTypes = {
  message: string.isRequired,
  buttonClass: string,
  buttonLabel: string,
  contentContainerClass: string,
  icon: node,
  iconClass: string,
  messageClass: string,
  onClick: func
};

export default PJNLoginState;
