import i18next from 'i18next';
import { useDispatch, useSelector } from 'react-redux';

import UbuntuModal from '#components/UbuntuModal';
import WorkspaceInfo from '#components/WorkspaceInfo';
import { MODALS } from '#redux/Modal/constants';
import StyledButton from '#components/StyledButton';
import { useModal } from '#hooks/useModal';
import WorkspaceActions from '#redux/Workspace/actions';
import AuthActions from '#redux/Auth/actions';
import LoadingWrapper from '#components/LoadingWrapper';
import { useOnModalOpen } from '#hooks/useOnModalOpen';

function NewWorspaceModal() {
  const dispatch = useDispatch();
  const { closeModal } = useModal(MODALS.NEW_WORKSPACE);
  const { currentWorkspace, currentWorkspaceLoading } = useSelector(state => state.workspaces);
  const { currentUser, currentUserLoading } = useSelector(state => state.auth);

  useOnModalOpen(MODALS.NEW_WORKSPACE, () => {
    dispatch(WorkspaceActions.getCurrentWorkspace());
    dispatch(AuthActions.getCurrentUser());
  });

  return (
    <UbuntuModal modal={MODALS.NEW_WORKSPACE} className="!h-116 !w-140 pb-8 pt-10" hideCloseButton>
      <LoadingWrapper
        loading={currentUserLoading || currentWorkspaceLoading || !currentUser || !currentWorkspace}>
        <div className="flex flex-col items-center justify-center">
          <h2 className="mb-4 text-center font-barlow text-2xl font-bold text-primary-300">
            {i18next.t('UbuntuWelcome:welcomeToUbuntu')}
          </h2>
          <p className="font-regular mb-6 text-center text-base text-neutral-700">
            {i18next.t('NewWorkspace:subtitle')}
          </p>
          <WorkspaceInfo
            workspace={currentWorkspace}
            role={currentUser?.role?.type}
            hideMembers
            className="mb-6 !h-40"
          />
          <p className="font-regular mb-6 text-center text-base text-neutral-700">
            {i18next.t('NewWorkspace:body')}
          </p>
          <StyledButton className="!w-full" onClick={closeModal}>
            {i18next.t('Buttons:accept')}
          </StyledButton>
        </div>
      </LoadingWrapper>
    </UbuntuModal>
  );
}

export default NewWorspaceModal;
