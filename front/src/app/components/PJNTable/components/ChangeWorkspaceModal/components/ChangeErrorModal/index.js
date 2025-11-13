import i18next from 'i18next';
import { useDispatch, useSelector } from 'react-redux';

import UbuntuModal from '#components/UbuntuModal';
import WorkspaceInfo from '#components/WorkspaceInfo';
import ButtonsContainer from '#components/ButtonsContainer';
import { MODALS } from '#redux/Modal/constants';
import { ReactComponent as Warning } from '#assets/toast-warning.svg';
import WorkspaceActions from '#redux/Workspace/actions';
import { ROLES } from '#constants/users';
import { useModal } from '#hooks/useModal';
import LoadingWrapper from '#components/LoadingWrapper';
import { useOnModalOpen } from '#hooks/useOnModalOpen';
import { useReload } from '#hooks/useReload';

import { getButtons } from './utils';

function ChangeErrorModal() {
  const dispatch = useDispatch();
  const { closeModal } = useModal(MODALS.CHANGE_WORKSPACE_ERROR);
  const { currentWorkspace, currentWorkspaceLoading } = useSelector(state => state.workspaces);
  const reload = useReload();

  // TODO: Change to redirect to workspace
  const onTransferRole = reload;

  useOnModalOpen(MODALS.CHANGE_WORKSPACE_ERROR, () => {
    dispatch(WorkspaceActions.getCurrentWorkspace());
  });

  return (
    <UbuntuModal modal={MODALS.CHANGE_WORKSPACE_ERROR} className="!h-116 !w-150 pb-8 pt-10" hideCloseButton>
      <LoadingWrapper loading={currentWorkspaceLoading || !currentWorkspace}>
        <div className="flex flex-col items-center justify-center">
          <h2 className="mb-6 w-96 text-center font-barlow text-2xl font-bold text-neutral-700">
            {i18next.t('ChangeWorkspaceError:title')}
          </h2>
          <p className="font-regular mb-4 text-center text-base text-neutral-700">
            {i18next.t('ChangeWorkspaceError:subtitle')}
          </p>
          <WorkspaceInfo workspace={currentWorkspace} role={ROLES.OWNER} hideMembers className="mb-4 !h-30" />
          <div className="mb-6 flex h-16 flex-row items-center justify-start gap-2">
            <Warning className="h-16 w-16" />
            <p className="text-base font-semibold !leading-5 text-neutral-700">
              {i18next.t('ChangeWorkspaceError:body')}
            </p>
          </div>
          <ButtonsContainer
            buttons={getButtons({ closeModal, onTransferRole })}
            containerClassName="flex w-full flex-row items-center justify-center gap-4"
          />
        </div>
      </LoadingWrapper>
    </UbuntuModal>
  );
}

export default ChangeErrorModal;
