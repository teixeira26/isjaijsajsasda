import i18next from 'i18next';

import Button from '#components/Button';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import EmptyState from '#components/EmptyState';

import styles from './styles.module.scss';

function NoFiles() {
  const { openModalWithData } = useModal(MODALS.PJN_LOGIN_MODAL);
  return (
    <EmptyState
      title={i18next.t('PJNTable:noLoadedFiles')}
      description={i18next.t('PJNTable:connectYourPJNCredential')}>
      <Button className={styles.connectButton} onClick={() => openModalWithData({ formOpen: true })}>
        {i18next.t('PJNTable:connect')}
      </Button>
    </EmptyState>
  );
}

export default NoFiles;
