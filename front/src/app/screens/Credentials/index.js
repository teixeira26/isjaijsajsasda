import i18next from 'i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import cn from 'classnames';

import { ReactComponent as Add } from '#assets/thin-add.svg';
import AuthActions from '#redux/Auth/actions';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import PJNLoginModal from '#components/PJNLoginModal';
import StyledButton from '#components/StyledButton';
import CredentialsTable from '#components/Credentials';

import styles from './styles.module.scss';
import DeleteCredentialModal from './components/DeleteCredentialModal';

function Credentials() {
  const dispatch = useDispatch();
  const { currentCredentials } = useSelector(state => state.auth);
  const { openModal: openPJNLoginModal, closeModal: closePjnLoginModal } = useModal(MODALS.PJN_LOGIN_MODAL);
  const getCredentials = () => dispatch(AuthActions.getCredentials());
  useEffect(() => {
    getCredentials();
  }, []);
  const { openModalWithData } = useModal(MODALS.DELETE_CREDENTIAL);

  return (
    <>
      <div className={styles.container}>
        <p className={cn('font-barlow', styles.pageTitle)}>{i18next.t('MyCredentials:title')}</p>
        <div className="my-8 flex w-full flex-row items-center justify-end">
          <StyledButton
            className="!w-fit gap-2"
            Icon={() => <Add className="h-5 w-5 [&>path]:stroke-inherit" />}
            onClick={openPJNLoginModal}>
            {i18next.t('MyCredentials:addCredentials')}
          </StyledButton>
        </div>
        <CredentialsTable onDelete={openModalWithData} credentials={currentCredentials} />
      </div>
      <DeleteCredentialModal getCredentials={getCredentials} />
      <PJNLoginModal handleCloseModal={closePjnLoginModal} onSuccess={getCredentials} skipFirstStep />
    </>
  );
}

export default Credentials;
