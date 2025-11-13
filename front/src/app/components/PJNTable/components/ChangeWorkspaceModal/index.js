import i18next from 'i18next';

import UbuntuModal from '#components/UbuntuModal';
import { MODALS } from '#redux/Modal/constants';
import WorkspaceInfo from '#components/WorkspaceInfo';
import ButtonsContainer from '#components/ButtonsContainer';
import LoadingWrapper from '#components/LoadingWrapper';

import { getButtons } from './utils';
import { useChangeWorkspaceModal } from './hooks';

function ChangeWorkspaceModal() {
  const {
    invitedWorkspace,
    currentWorkspace,
    role,
    loading,
    acceptInvitationLoading,
    onCancel,
    onChangeWorkspace
  } = useChangeWorkspaceModal();

  return (
    <UbuntuModal modal={MODALS.CHANGE_WORKSPACE} className="!h-146 !w-150 pb-8 pt-15" hideCloseButton>
      <LoadingWrapper loading={loading}>
        <div className="flex flex-col items-center justify-center">
          <h2 className="mb-6 text-center font-barlow text-2xl font-bold text-neutral-700">
            {i18next.t('ChangeWorkspace:title')}
          </h2>
          <p className="font-regular mb-2 text-center text-base text-neutral-700">
            {i18next.t('ChangeWorkspace:subtitle')}
          </p>
          <WorkspaceInfo workspace={invitedWorkspace} role={role} hideMembers className="mb-6 !h-30" />
          <div className="mb-6 flex h-18 w-full flex-col items-center justify-center bg-neutral-100">
            <p className="font-regular text-center text-base text-neutral-700">
              {i18next.t('ChangeWorkspace:currentWorkspace')}
            </p>
            <p className="text-center text-base font-bold text-neutral-700">{currentWorkspace?.name}</p>
          </div>
          <p className="font-regular mb-12 text-center text-base text-neutral-700">
            {i18next.t('ChangeWorkspace:body')}
          </p>
          <ButtonsContainer
            buttons={getButtons({ onCancel, onChangeWorkspace, acceptInvitationLoading })}
            containerClassName="flex w-full flex-row items-center justify-center gap-4"
          />
        </div>
      </LoadingWrapper>
    </UbuntuModal>
  );
}

export default ChangeWorkspaceModal;
