import i18next from 'i18next';

import CredentialResultModal from '../CredentialResultModal';

import { MODALS } from '#redux/Modal/constants';

import styles from './styles.module.scss';

function CannotAddCredentialModal() {
  return (
    <CredentialResultModal
      modalName={MODALS.CANNOT_ADD_CREDENTIAL}
      subtitle={i18next.t('MyCredentials:soonWillBeAvailable')}
      title={i18next.t('MyCredentials:notAvailableOption')}
      contentContainerClassName={styles.contentContainer}
      containerClassName={styles.modalContainer}
    />
  );
}

export default CannotAddCredentialModal;
