import i18next from 'i18next';
import { func } from 'prop-types';

import styles from '../../styles.module.scss';

import Button from '#components/Button';

function ImportFailButtons({ onCancel, onRetry }) {
  return (
    <>
      <Button className={styles.cancelButton} onClick={onCancel}>
        {i18next.t('ImportFail:cancel')}
      </Button>
      <Button className={styles.retryButton} onClick={onRetry}>
        {i18next.t('ImportFail:retry')}
      </Button>
    </>
  );
}

ImportFailButtons.propTypes = {
  onCancel: func,
  onRetry: func
};

export default ImportFailButtons;
