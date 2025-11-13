import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { ROLES } from '#constants/users';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import WorkspaceActions from '#redux/Workspace/actions';
import AuthActions from '#redux/Auth/actions';
import LocalStorage from '#services/LocalStorageService';
import { useOnModalOpen } from '#hooks/useOnModalOpen';
import { useReload } from '#hooks/useReload';

export const useChangeWorkspaceModal = () => {
  const dispatch = useDispatch();
  const { closeModal } = useModal(MODALS.CHANGE_WORKSPACE);
  const { openModal: openErrorModal } = useModal(MODALS.CHANGE_WORKSPACE_ERROR);
  const invitation = LocalStorage.getInvitationManager();
  const {
    getWorkspace: invitedWorkspace,
    getWorkspaceLoading,
    currentWorkspaceLoading,
    currentWorkspace,
    acceptInvitationLoading
  } = useSelector(state => state.workspaces);
  const { currentUser, currentUserLoading } = useSelector(state => state.auth);
  const role = useMemo(() => invitedWorkspace?.inviteId?.role, [invitedWorkspace]);
  const reload = useReload();

  const onCancel = () => {
    LocalStorage.removeInvitationManager();
    closeModal();
  };

  const loading = useMemo(
    () =>
      getWorkspaceLoading ||
      currentWorkspaceLoading ||
      currentUserLoading ||
      !invitedWorkspace ||
      !currentUser ||
      !currentWorkspace,
    [
      getWorkspaceLoading,
      currentWorkspaceLoading,
      currentUserLoading,
      invitedWorkspace,
      currentUser,
      currentWorkspace
    ]
  );

  const onChangeWorkspace = () => {
    if (currentUser?.role?.type === ROLES.OWNER) {
      LocalStorage.removeInvitationManager();
      closeModal();
      openErrorModal();
    } else {
      // TODO: Migrate credentials and information to new workspace, remove associated evidences and events
      dispatch(
        WorkspaceActions.acceptInvitation(invitation.workspace, () => {
          LocalStorage.removeInvitationManager();
          LocalStorage.setNewWorkspace(true);
          closeModal();
          reload();
        })
      );
    }
  };

  useOnModalOpen(MODALS.CHANGE_WORKSPACE, () => {
    dispatch(AuthActions.getCurrentUser());
    dispatch(WorkspaceActions.getWorkspaceById(invitation.workspace));
    dispatch(WorkspaceActions.getCurrentWorkspace());
  });

  return {
    invitedWorkspace,
    getWorkspaceLoading,
    currentWorkspaceLoading,
    currentWorkspace,
    currentUser,
    currentUserLoading,
    acceptInvitationLoading,
    role,
    loading,
    onCancel,
    onChangeWorkspace
  };
};
