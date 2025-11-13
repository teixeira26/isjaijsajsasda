import { useDispatch } from 'react-redux';
import i18next from 'i18next';

import WorkspaceModal from '../WorkspaceModal';

import WorkspaceActions from '#redux/Workspace/actions';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';

function DeleteWorkspaceModal() {
  const dispatch = useDispatch();
  const { openModal } = useModal(MODALS.CREATE_WORKSPACE_MODAL);

  const handleSuccess = onSuccess => {
    onSuccess?.();
    openModal();
  };

  const handleDelete = onSuccess => {
    dispatch(WorkspaceActions.deleteWorkspace(() => handleSuccess(onSuccess)));
  };

  return (
    <WorkspaceModal
      modal={MODALS.DELETE_WORKSPACE_MODAL}
      primaryAction={handleDelete}
      primaryText={i18next.t('WorkspaceConfiguration:delete')}
      title={i18next.t('WorkspaceConfiguration:deleteWorkspaceModal')}
      subtitle={i18next.t('WorkspaceConfiguration:deleteWorkspace')}
      description={i18next.t('WorkspaceConfiguration:deleteDescription')}
    />
  );
}

export default DeleteWorkspaceModal;
