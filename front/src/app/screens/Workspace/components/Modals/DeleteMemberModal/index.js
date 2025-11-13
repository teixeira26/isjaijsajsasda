import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import i18next from 'i18next';

import { getButtons } from '../utils';

import WorkspaceActions from '#redux/Workspace/actions';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import { useUbuntuToast } from '#hooks/useUbuntuToast';
import ComponentsList from '#components/ComponentsList';
import Button from '#components/Button';
import UbuntuModal from '#components/UbuntuModal';
import { isExpired } from '#models/workspace';

import { getModalData } from './utils';

function DeleteMemberModal() {
  const dispatch = useDispatch();
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { closeModal, modalData } = useModal(MODALS.DELETE_MEMBER_MODAL);
  const [loading, setLoading] = useState(false);
  const { showToast } = useUbuntuToast({
    title: i18next.t('WorkspaceModal:successDeleteMemberToast')
  });
  const { showToast: showDeleteInvitationToast } = useUbuntuToast({
    title: i18next.t('WorkspaceModal:successDeleteInvitationToast')
  });

  const handleCloseModal = () => {
    setLoading(false);
    closeModal();
  };

  const onSuccess = () => {
    handleCloseModal();
    return isExpired(modalData?.invitationStatus) ? showDeleteInvitationToast() : showToast();
  };

  const deleteInvitation = () => {
    dispatch(
      WorkspaceActions.deleteInvitation(
        { workspace: currentWorkspace.id, inviteId: modalData?.id },
        onSuccess
      )
    );
  };

  const deleteMember = () => {
    dispatch(WorkspaceActions.deleteMember(modalData?.id, onSuccess));
  };

  const { key, title, member, description, onDelete } = getModalData({
    invitationStatus: modalData?.invitationStatus,
    deleteInvitation,
    deleteMember,
    name: modalData?.name,
    email: modalData?.email
  });

  const handleDelete = () => {
    setLoading(true);
    onDelete();
  };

  return (
    <UbuntuModal modal={MODALS.DELETE_MEMBER_MODAL} className="!w-240 !h-auto">
      <div className="flex flex-col items-center justify-center py-6">
        <h2 className="my-6 font-barlow text-2xl font-bold">{title}</h2>
        <div className="w-full rounded-lg bg-neutral-190 p-3 text-center">
          {i18next.t(`WorkspaceModal:${key}`)}
          <span className="font-bold">{member}</span>
        </div>
        <p className="my-6 text-center">{description}</p>
        <ComponentsList
          containerClassName="w-full gap-4 flex flex-row items-center justify-center mt-7"
          childrens={getButtons({
            onClose: handleCloseModal,
            primaryAction: handleDelete,
            primaryText: i18next.t('WorkspaceModal:delete'),
            loading
          })}
          component={Button}
        />
      </div>
    </UbuntuModal>
  );
}

export default DeleteMemberModal;
