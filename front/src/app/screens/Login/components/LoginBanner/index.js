import React from 'react';
import i18next from 'i18next';

import logo from '#assets/logo.png';

import styles from './styles.module.scss';

function LoginBanner() {
  return (
    <div className={styles.banner}>
      <img src={logo} className={styles.logo} />
      <span className={styles.description}>{i18next.t('Login:banner')}</span>
    </div>
  );
}

export default LoginBanner;
