import React from 'react';

import iconClose from '#assets/close.svg';

import styles from './styles.module.scss';

export const getTopMessageButtons = (onClickButton, showCloseButton, buttonLabel, onClose) => [
  {
    key: 'mainButton',
    showCondition: !!onClickButton,
    onClick: onClickButton,
    className: styles.bigButton,
    children: buttonLabel
  },
  {
    key: 'closeButton',
    showCondition: showCloseButton,
    onClick: onClose,
    className: styles.closeIcon,
    children: <img src={iconClose} className={styles.closeIcon} />
  }
];
