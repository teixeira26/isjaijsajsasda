import React from 'react';
import cn from 'classnames';
import { bool, func, string } from 'prop-types';

import ComponentsList from '../ComponentsList';
import Button from '../Button';

import useDelayState from '#hooks/useDelayState';
import { CLOSING_ANIMATION_TIME } from '#constants/animations';

import styles from './styles.module.scss';
import { getTopMessageButtons } from './utils';

function TopMessage({ text, icon, showCloseButton = true, onClickButton, buttonLabel }) {
  const [isOpen, setIsOpen, isClosing] = useDelayState(true, { false: CLOSING_ANIMATION_TIME - 10 });
  const onClose = () => setIsOpen(false);

  return isOpen ? (
    <div className={cn(styles.rowContainer, { [styles.isClosing]: isClosing })}>
      <div className={styles.messageContainer}>
        {icon && <img src={icon} className={styles.lockIcon} />}
        <span className={styles.message}>{text}</span>
      </div>
      <ComponentsList
        childrens={getTopMessageButtons(onClickButton, showCloseButton, buttonLabel, onClose)}
        component={Button}
      />
    </div>
  ) : null;
}

TopMessage.propTypes = {
  buttonLabel: string,
  icon: string,
  showCloseButton: bool,
  text: string,
  onClickButton: func
};

export default TopMessage;
