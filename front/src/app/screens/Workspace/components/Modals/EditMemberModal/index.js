import i18next from 'i18next';

import { getButtons } from '../utils';

import { MODALS } from '#redux/Modal/constants';
import ComponentsList from '#components/ComponentsList';
import Button from '#components/Button';
import UbuntuModal from '#components/UbuntuModal';
import Select from '#components/Select';
import { TYPE } from '#components/Select/constants';
import { ReactComponent as WarningIcon } from '#assets/warning.svg';

import { useEditModal } from './hooks';

function EditMemberModal() {
  const {
    handleCloseModal,
    getDefaultValue,
    handleRoleSelect,
    handleDelete,
    options,
    loading,
    modalData,
    ownerWarning
  } = useEditModal();

  return (
    <UbuntuModal modal={MODALS.EDIT_MEMBER_MODAL} className="!w-240 !h-auto !min-h-96">
      <div className="flex flex-col items-center justify-center py-6">
        <h2 className="my-6 font-barlow text-2xl font-bold">{i18next.t('WorkspaceModal:editModalTitle')}</h2>
        <div className="w-full rounded-lg bg-neutral-190 p-3 text-center">
          {i18next.t('WorkspaceModal:editModalDescription')}
          <span className="font-bold">{`${modalData?.name} (${modalData?.email})`}</span>
        </div>
        <Select
          className="relative my-6 mb-2 flex w-full flex-col"
          type={TYPE.SINGLE_OPTION}
          defaultValue={getDefaultValue()}
          options={options}
          onSelect={handleRoleSelect}
          label={i18next.t('LawyerOnboarding:role')}
          showError={false}
        />
        {ownerWarning && (
          <div className="flex w-full flex-row items-start justify-start pb-6">
            <WarningIcon className="h-16 w-16" />
            <p className="ml-2 mt-4 font-semibold">
              {i18next.t('WorkspaceModal:editModalWarning', { user: modalData?.name })}
            </p>
          </div>
        )}
        <ComponentsList
          containerClassName="w-full gap-4 flex flex-row items-center justify-center mt-7"
          childrens={getButtons({
            onClose: handleCloseModal,
            primaryAction: handleDelete,
            primaryText: i18next.t('WorkspaceModal:save'),
            loading
          })}
          component={Button}
        />
      </div>
    </UbuntuModal>
  );
}

export default EditMemberModal;
