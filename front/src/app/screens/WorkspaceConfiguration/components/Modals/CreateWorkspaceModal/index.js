import { useDispatch } from 'react-redux';
import i18next from 'i18next';

import WorkspaceModal from '../WorkspaceModal';

import AuthActions from '#redux/Auth/actions';
import LocalStorage from '#services/LocalStorageService';
import { MODALS } from '#redux/Modal/constants';
import { useLogout } from '#hooks/useLogout';

function CreateWorkspaceModal() {
  const dispatch = useDispatch();
  const handleLogout = useLogout();

  const handleCreate = onSuccess => {
    LocalStorage.setWorkspaceRedirect(true);
    onSuccess?.();
    dispatch(AuthActions.getCurrentUser());
  };

  return (
    <WorkspaceModal
      modal={MODALS.CREATE_WORKSPACE_MODAL}
      primaryAction={handleCreate}
      primaryText={i18next.t('WorkspaceConfiguration:create')}
      secondaryAction={handleLogout}
      secondaryText={i18next.t('WorkspaceConfiguration:logout')}
      title={i18next.t('WorkspaceConfiguration:createWorkspaceModal')}
      subtitle={i18next.t('WorkspaceConfiguration:createWorkspace')}
      description={i18next.t('WorkspaceConfiguration:createDescription')}
    />
  );
}

export default CreateWorkspaceModal;
