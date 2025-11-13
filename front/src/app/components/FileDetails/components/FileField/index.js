import { string } from 'prop-types';
import i18next from 'i18next';

import styles from './styles.module.scss';

function FileField({ label, children }) {
  return (
    <div className={styles.field}>
      <p className={styles.label}>{i18next.t(`FileDetails:${label}`)}</p>
      <h5 className={styles.value}>{children}</h5>
    </div>
  );
}

FileField.propTypes = {
  label: string
};

export default FileField;
