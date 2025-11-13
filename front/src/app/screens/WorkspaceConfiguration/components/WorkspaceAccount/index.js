import i18next from 'i18next';
import { useSelector } from 'react-redux';

import StyledButton from '#components/StyledButton';
import { BUTTON_INTENTS, BUTTON_SIZES } from '#components/StyledButton/constants';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import Button from '#components/Button';
import { isOwner } from '#models/workspace';

function WorkspaceAccount() {
  const currentUser = useSelector(state => state.auth.currentUser);
  const { openModalWithData } = useModal(MODALS.ABANDON_WORKSPACE_MODAL);
  const { openModal } = useModal(MODALS.DELETE_WORKSPACE_MODAL);
  const handleAbandon = () => {
    openModalWithData({ id: currentUser?.id, role: currentUser?.role.type });
  };
  return (
    <div className="mb-3 mt-8 flex w-full flex-row justify-start">
      <h3 className="flex h-9 w-96 flex-row items-center text-xl font-bold text-neutral-700">
        {i18next.t('WorkspaceConfiguration:account')}
      </h3>
      <div className="flex flex-col">
        <div className="mb-6 flex flex-row items-center justify-between">
          <div className="flex flex-col">
            <span className="text-base text-neutral-700">
              {i18next.t(`WorkspaceConfiguration:account${currentUser?.role.type}`)}
            </span>
            <StyledButton
              className="mt-6 !w-auto max-w-max"
              onClick={handleAbandon}
              size={BUTTON_SIZES.MEDIUM}
              intent={BUTTON_INTENTS.SECONDARY}>
              {i18next.t('WorkspaceConfiguration:abandon')}
            </StyledButton>
            {isOwner(currentUser?.role?.type) && (
              <Button
                className="mt-6 !w-auto max-w-max font-bold text-danger-300 underline"
                onClick={openModal}>
                {i18next.t('WorkspaceConfiguration:delete')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkspaceAccount;
