import React from 'react';
import i18next from 'i18next';

import styles from './styles.module.scss';

function LoginDivider() {
  return (
    <div className={styles.dividerContainer}>
      <div className={styles.divider} />
      <span className={styles.dividerText}>{i18next.t('Login:or')}</span>
      <div className={styles.divider} />
    </div>
  );
}

export default LoginDivider;
