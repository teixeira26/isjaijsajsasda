import { useMemo, useState } from 'react';
import i18next from 'i18next';
import { useDispatch } from 'react-redux';

import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import { ROLES } from '#constants/users';
import { useUbuntuToast } from '#hooks/useUbuntuToast';
import UsersActions from '#redux/Users/actions';
import WorkspaceActions from '#redux/Workspace/actions';

export const useEditModal = () => {
  const dispatch = useDispatch();
  const { closeModal, modalData } = useModal(MODALS.EDIT_MEMBER_MODAL);
  const [loading, setLoading] = useState(false);
  const [ownerWarning, setOwnerWarning] = useState(false);

  const handleCloseModal = () => {
    setLoading(false);
    closeModal();
  };

  const options = useMemo(
    () => [
      { value: ROLES.ADMIN, label: i18next.t('LawyerOnboarding:admin') },
      { value: ROLES.LAWYER, label: i18next.t('LawyerOnboarding:lawyer') }
    ],
    []
  );

  const getDefaultValue = () => options.find(option => option.value === modalData?.role);

  const [role, setRole] = useState(modalData?.role);

  const { showToast } = useUbuntuToast({
    title: i18next.t(`WorkspaceModal:successEditMemberToast${role}`),
    subtitle: ownerWarning ? i18next.t('WorkspaceModal:descriptionEditMemberToast') : null
  });

  const onSuccess = () => {
    handleCloseModal();
    dispatch(WorkspaceActions.getMembersOfWorkspace());
    showToast();
  };

  const handleDelete = () => {
    setLoading(true);
    dispatch(UsersActions.updateUserById(modalData?.id, { role: { type: role } }, onSuccess));
  };

  const handleRoleSelect = value => {
    setOwnerWarning(value === ROLES.OWNER);
    setRole(value);
  };

  return {
    handleCloseModal,
    getDefaultValue,
    handleRoleSelect,
    handleDelete,
    options,
    role,
    loading,
    modalData,
    ownerWarning
  };
};
