import i18next from 'i18next';
import { useDispatch } from 'react-redux';

import CredentialResultModal from '../CredentialResultModal';

import AuthActions from '#redux/Auth/actions';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';

import styles from './styles.module.scss';
import { getConfirmDeleteButtons } from './utils';

function DeleteCredentialModal() {
  const dispatch = useDispatch();
  const { closeModal, modalData } = useModal(MODALS.DELETE_CREDENTIAL);
  const cuit = modalData?.cuit;
  const onConfirmDelete = () => {
    dispatch(AuthActions.deleteCredential(modalData?.credentialId));
    closeModal();
  };
  return (
    <CredentialResultModal
      bodyText={i18next.t('MyCredentials:warningMessage')}
      bodyTextClassName={styles.warningMessage}
      buttons={getConfirmDeleteButtons({ onConfirmDelete, onCancel: closeModal })}
      modalName={MODALS.DELETE_CREDENTIAL}
      subtitle={i18next.t('MyCredentials:cuitNumber', { cuit })}
      title={i18next.t('MyCredentials:confirmDelete')}
    />
  );
}

export default DeleteCredentialModal;
