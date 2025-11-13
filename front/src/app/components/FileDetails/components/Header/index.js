import i18next from 'i18next';
import { string } from 'prop-types';
import { Trans } from 'react-i18next';

import styles from './styles.module.scss';

function Header({ number }) {
  return (
    <div className={styles.container}>
      <p className={styles.pageTitle}>
        <Trans
          i18n={i18next}
          i18nKey="Header:title"
          values={{ number }}
          components={{ dec: <p className={styles.number} /> }}
          shouldUnescape
        />
      </p>
    </div>
  );
}

Header.propTypes = {
  number: string
};

export default Header;
