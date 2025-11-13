import i18next from 'i18next';
import { string } from 'prop-types';

import styles from '../../styles.module.scss';

function Field({ label, value }) {
  return (
    <div className={styles.fieldContainer}>
      {label && <span className={styles.fieldTitle}>{label}</span>}
      <span className={styles.fieldText}>{value || i18next.t('EvidenceDataModal:default')}</span>
    </div>
  );
}

Field.propTypes = {
  label: string,
  value: string
};

export default Field;
