import i18next from 'i18next';
import { useState } from 'react';
import { useDispatch } from 'react-redux';

import { getButtons } from '../utils';

import { MODALS } from '#redux/Modal/constants';
import ComponentsList from '#components/ComponentsList';
import Button from '#components/Button';
import UbuntuModal from '#components/UbuntuModal';
import { ReactComponent as WarningIcon } from '#assets/warning.svg';
import { useModal } from '#hooks/useModal';
import { isOwner } from '#models/workspace';
import WorkspaceActions from '#redux/Workspace/actions';
import AuthActions from '#redux/Auth/actions';
import LocalStorage from '#services/LocalStorageService';

function AbandonWorkspaceModal() {
  const dispatch = useDispatch();
  const { closeModal, modalData } = useModal(MODALS.ABANDON_WORKSPACE_MODAL);
  const [loading, setLoading] = useState(false);

  const handleCloseModal = () => {
    setLoading(false);
    closeModal();
  };

  const onSuccess = () => {
    handleCloseModal();
    LocalStorage.setWorkspaceRedirect(true);
    dispatch(AuthActions.getCurrentUser());
  };

  const handleAbandon = () => {
    setLoading(true);
    dispatch(WorkspaceActions.abandonWorkspace(onSuccess));
  };

  return (
    <UbuntuModal modal={MODALS.ABANDON_WORKSPACE_MODAL} className="!w-240 !h-auto">
      <div className="flex flex-col items-center justify-center py-6">
        <h2 className="my-6 font-barlow text-2xl font-bold">
          {i18next.t(`WorkspaceModal:abandonModalTitle${modalData?.role}`)}
        </h2>
        {isOwner(modalData?.role) ? (
          <div className="mb-11 flex w-full flex-row items-start justify-start">
            <WarningIcon className="h-16 w-16" />
            <p className="ml-2 mt-2 font-semibold">{i18next.t('WorkspaceModal:abandonModalDescOwner')}</p>
          </div>
        ) : (
          <div>
            <span className="text-center">{i18next.t('WorkspaceModal:abandonModalDescLawyer')}</span>
            <ComponentsList
              containerClassName="w-full gap-4 flex flex-row items-center justify-center mt-7"
              childrens={getButtons({
                onClose: handleCloseModal,
                primaryAction: handleAbandon,
                primaryText: i18next.t('WorkspaceModal:abandon'),
                loading
              })}
              component={Button}
            />
          </div>
        )}
      </div>
    </UbuntuModal>
  );
}

export default AbandonWorkspaceModal;
