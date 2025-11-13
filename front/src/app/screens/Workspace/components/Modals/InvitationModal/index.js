import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { arrayOf, bool, shape } from 'prop-types';
import cn from 'classnames';
import i18next from 'i18next';

import WorkspaceActions from '#redux/Workspace/actions';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import CustomModal from '#components/CustomModal';
import FormWrapper from '#components/FormWrapper';
import { isEmptyElement } from '#utils/array';
import { useUbuntuToast } from '#hooks/useUbuntuToast';

import { getButtons, getFields } from './utils';

function InvitationModal({ clearErrors, workspaceMembers, currentUser }) {
  const dispatch = useDispatch();
  const { isOpen, closeModal } = useModal(MODALS.INVITE_MEMBER_MODAL);
  const [loading, setLoading] = useState(false);
  const { showToast } = useUbuntuToast({
    title: i18next.t('WorkspaceModal:successInvitationsToast')
  });

  const handleCloseModal = () => {
    setLoading(false);
    closeModal();
  };

  const onSuccess = () => {
    handleCloseModal();
    showToast();
  };

  const onSubmit = ({ inviteIds }) => {
    if (!!inviteIds && !isEmptyElement(inviteIds)) {
      setLoading(true);
      dispatch(WorkspaceActions.inviteToWorkspace({ inviteIds }, onSuccess));
    }
  };

  return (
    <CustomModal
      className="!w-240 !h-auto !border-t-8 !border-solid !border-primary-300"
      headerClassName={cn('flex flex-row !justify-end !m-0')}
      modal={MODALS.INVITE_MEMBER_MODAL}
      isOpen={isOpen}
      onClose={handleCloseModal}>
      <div className="flex flex-col items-center justify-center px-8 py-6">
        <h2 className="mb-6 mt-1 font-barlow text-2xl font-bold">
          {i18next.t('WorkspaceModal:inviteMembers')}
        </h2>
        <FormWrapper
          containerClassName="w-full flex-col flex items-center justify-center"
          formContainerClassName="w-full"
          onSubmit={onSubmit}
          buttonsContainerClassName="w-full gap-4 flex flex-row items-center justify-center mt-7"
          getButtons={getButtons(handleCloseModal, loading)}
          getComponents={getFields(workspaceMembers, currentUser)}
          clearErrors={clearErrors}
        />
      </div>
    </CustomModal>
  );
}

InvitationModal.propTypes = {
  clearErrors: bool,
  currentUser: shape({}),
  workspaceMembers: arrayOf(shape({}))
};

export default InvitationModal;
