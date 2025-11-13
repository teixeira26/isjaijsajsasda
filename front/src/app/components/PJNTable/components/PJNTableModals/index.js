import { bool, func, string } from 'prop-types';

import ChangeWorkspaceModal from '../ChangeWorkspaceModal';
import ChangeErrorModal from '../ChangeWorkspaceModal/components/ChangeErrorModal';
import NewWorspaceModal from '../ChangeWorkspaceModal/components/NewWorkspaceModal';
import PublicFileImportModal from '../PublicFileImportModal';

import PJNLoginModal from '#components/PJNLoginModal';
import NotificationConfigurationModal from '#components/NotificationConfigurationModal';
import { headValues as headValuesPropTypes } from '#components/BasicTable/propTypes';
import ActionModal from '#components/ActionModal';
import { MODALS } from '#redux/Modal/constants';
import PJNDeleteFileModal from '#components/PJNDeleteFileModal';

function PJNTableModals({
  setSelectedFile,
  getFiles,
  headers,
  closeLoginModal,
  setIsImporting,
  handleSeePlans,
  subscription,
  withActionButton
}) {
  return (
    <>
      <ChangeWorkspaceModal />
      <ChangeErrorModal />
      <NewWorspaceModal />
      <ActionModal modal={MODALS.SUBSCRIBE} onClick={handleSeePlans} />
      <ActionModal
        modal={MODALS.IMPORT_LIMIT}
        onClick={handleSeePlans}
        value={subscription}
        withActionButton={withActionButton}
      />
      <NotificationConfigurationModal />
      <PublicFileImportModal setSelectedFile={setSelectedFile} getFiles={getFiles} headValues={headers} />
      <PJNLoginModal
        handleCloseModal={closeLoginModal}
        setIsImporting={setIsImporting}
        getCredentialsAfterCreation={false}
      />
      <PJNDeleteFileModal />
    </>
  );
}

PJNTableModals.propTypes = {
  closeLoginModal: func,
  getFiles: func,
  handleSeePlans: func,
  headers: headValuesPropTypes,
  setIsImporting: func,
  setSelectedFile: func,
  subscription: string,
  withActionButton: bool
};

export default PJNTableModals;
