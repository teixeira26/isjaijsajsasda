import i18next from 'i18next';
import { func, string } from 'prop-types';
import React, { useEffect } from 'react';

import Button from '#components/Button';
import CustomModal from '#components/CustomModal';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';

import styles from './styles.module.scss';
import { getModalMessage } from './utils';

// eslint-disable-next-line no-empty-function
function LoginErrorModal({ error, onAccept = () => {} }) {
  const { closeModal, isOpen, openModal } = useModal(MODALS.LOGIN_ERROR);
  const onClick = () => {
    onAccept();
    closeModal();
  };

  useEffect(() => {
    if (error) {
      openModal();
    }
  }, [error]);

  return (
    <CustomModal isOpen={isOpen} hideCloseButton className={styles.container}>
      <span className={styles.title}>{getModalMessage(error)}</span>
      <Button onClick={onClick} className={styles.button}>
        {i18next.t('LoginError:accept')}
      </Button>
    </CustomModal>
  );
}

LoginErrorModal.propTypes = {
  error: string,
  onAccept: func
};

export default LoginErrorModal;
