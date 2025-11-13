import { useState } from 'react';
import { useDispatch } from 'react-redux';
import i18next from 'i18next';

import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import { useUbuntuToast } from '#hooks/useUbuntuToast';
import ComponentsList from '#components/ComponentsList';
import Button from '#components/Button';
import UbuntuModal from '#components/UbuntuModal';
import actionCreators from '#redux/LegalCases/actions';

import { getButtons } from './utils';

function PJNDeleteFileModal() {
  const dispatch = useDispatch();
  const { closeModal, modalData } = useModal(MODALS.PJN_DELETE_FILE_MODAL);
  const [loading, setLoading] = useState(false);
  const { showToast } = useUbuntuToast({
    title: i18next.t('PJNDeleteFileModal:successMessage')
  });
  const handleCloseModal = () => {
    setLoading(false);
    closeModal();
  };

  const onSuccess = () => {
    handleCloseModal();
    modalData?.getFiles();
    return showToast();
  };

  const deleteCase = () => {
    dispatch(actionCreators.deleteCase(modalData?.id, onSuccess));
  };

  const handleDelete = () => {
    setLoading(true);
    deleteCase();
  };

  return (
    <UbuntuModal modal={MODALS.PJN_DELETE_FILE_MODAL} className="!w-240 !h-auto">
      <div className="flex flex-col items-center justify-center py-6">
        <h2 className="my-6 font-barlow text-2xl font-bold">
          {i18next.t('PJNDeleteFileModal:deleteModalTitle')}
        </h2>
        <p className="my-6 text-center">{i18next.t('PJNDeleteFileModal:deleteMessage')}</p>
        <ComponentsList
          containerClassName="w-full gap-4 flex flex-row items-center justify-center mt-7"
          childrens={getButtons({
            onClose: handleCloseModal,
            primaryAction: handleDelete,
            primaryText: i18next.t('PJNDeleteFileModal:delete'),
            loading
          })}
          component={Button}
        />
      </div>
    </UbuntuModal>
  );
}

export default PJNDeleteFileModal;
