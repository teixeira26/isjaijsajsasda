import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import cn from 'classnames';
import i18next from 'i18next';

import WorkspaceActions from '#redux/Workspace/actions';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import CustomModal from '#components/CustomModal';
import FormWrapper from '#components/FormWrapper';

import { getButtons } from './utils';
import { FIELDS } from './constants';

function ChangeNameModal() {
  const dispatch = useDispatch();
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { isOpen, closeModal } = useModal(MODALS.EDIT_WORKSPACE_NAME_MODAL);
  const [loading, setLoading] = useState(false);

  const handleCloseModal = () => {
    setLoading(false);
    closeModal();
  };

  const onSubmit = ({ name }) => {
    setLoading(true);
    dispatch(
      WorkspaceActions.editWorkspace({ picture: currentWorkspace?.picture || '', name }, handleCloseModal)
    );
  };

  return (
    <CustomModal
      className="!w-240 !h-auto !border-t-8 !border-solid !border-primary-300"
      headerClassName={cn('flex flex-row !justify-end !m-0')}
      modal={MODALS.EDIT_WORKSPACE_NAME_MODAL}
      isOpen={isOpen}
      onClose={handleCloseModal}>
      <div className="mt-6 flex flex-col items-center justify-center px-8 py-6">
        <h2 className="mb-6 mt-1 font-barlow text-2xl font-bold">
          {i18next.t('WorkspaceConfiguration:changeNameModal')}
        </h2>
        <FormWrapper
          containerClassName="w-full flex-col flex items-center justify-center"
          formContainerClassName="w-full"
          onSubmit={onSubmit}
          buttonsContainerClassName="w-full gap-4 flex flex-row items-center justify-center mt-7"
          getButtons={getButtons(handleCloseModal, loading)}
          getComponents={() => FIELDS}
        />
      </div>
    </CustomModal>
  );
}

export default ChangeNameModal;
