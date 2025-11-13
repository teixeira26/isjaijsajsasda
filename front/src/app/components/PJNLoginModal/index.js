import { bool, func } from 'prop-types';
import cn from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useState } from 'react';

import CustomModal from '#components/CustomModal';
import { MODALS } from '#redux/Modal/constants';
import AuthActions from '#redux/Auth/actions';
import { mapCredentialsValues } from '#utils/credentials';
import { SYSTEM_TYPES } from '#constants/legalSystems';
import { useModal } from '#hooks/useModal';
import MixpanelService from '#services/MixpanelService';
import { MIXPANEL_EVENTS } from '#constants/mixpanel';
import { currentDate } from '#utils/date';

import UbuntuWelcome from './Components/UbuntuWelcome';
import PJNLoginForm from './Components/PJNLoginForm';

function PJNLoginModal({ handleCloseModal, setIsImporting, skipFirstStep, getCredentialsAfterCreation }) {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const [enterCredentials, setEnterCredentials] = useState(skipFirstStep);
  const { isOpen, modalData } = useModal(MODALS.PJN_LOGIN_MODAL);

  useEffect(() => {
    if (modalData?.formOpen) {
      setEnterCredentials(true);
    }
  }, [modalData]);

  const onCreateCredentialSuccess = () => {
    setIsImporting(true);
    MixpanelService.track(MIXPANEL_EVENTS.CREDENTIAL_LOADED, {
      userId: currentUser?.id,
      userSurname: currentUser?.surname,
      userEmail: currentUser?.email,
      workspaceId: currentUser?.workspace,
      workspaceName: currentWorkspace?.name,
      credentialTimestamp: currentDate().toString()
    });
  };

  const onSubmit = values => {
    dispatch(AuthActions.setCreateCredentialError(null));
    dispatch(
      AuthActions.createCredential(
        mapCredentialsValues(values, SYSTEM_TYPES.PJN),
        onCreateCredentialSuccess,
        getCredentialsAfterCreation
      )
    );
  };

  const onContinue = () => setEnterCredentials(true);

  return (
    <CustomModal
      className="!h-auto !w-140 !border-t-8 !border-solid !border-primary-300"
      closeButtonClassName={cn({ hidden: !skipFirstStep })}
      headerClassName={cn('flex flex-row !justify-end !m-0')}
      modal={MODALS.PJN_LOGIN_MODAL}
      isOpen={isOpen}
      onClose={handleCloseModal}
      shouldCloseOnOverlayClick={skipFirstStep}>
      <div className="flex flex-col items-center justify-center">
        {enterCredentials ? (
          <PJNLoginForm onSubmit={onSubmit} notWelcome={skipFirstStep} onClose={handleCloseModal} />
        ) : (
          <UbuntuWelcome onContinue={onContinue} />
        )}
      </div>
    </CustomModal>
  );
}

PJNLoginModal.propTypes = {
  getCredentialsAfterCreation: bool,
  handleCloseModal: func,
  setIsImporting: func,
  skipFirstStep: bool
};

PJNLoginModal.defaultProps = {
  getCredentialsAfterCreation: true,
  setIsImporting: () => null,
  skipFirstStep: false
};

export default PJNLoginModal;
