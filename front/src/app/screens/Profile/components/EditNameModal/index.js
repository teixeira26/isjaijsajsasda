import { useDispatch, useSelector } from 'react-redux';

import CustomModal from '#components/CustomModal';
import { MODALS } from '#redux/Modal/constants';
import FormWrapper from '#components/FormWrapper';
import { useModal } from '#hooks/useModal';
import AuthActions from '#redux/Auth/actions';

import { getDefaultValues, getNameFields, getSubmitButton } from './utils';
import styles from './styles.module.scss';

function EditNameModal() {
  const dispatch = useDispatch();
  const { currentUser, currentUserLoading, updateUserLoading } = useSelector(state => state.auth);
  const { closeModal } = useModal(MODALS.EDIT_NAME);

  const onSubmit = values => {
    dispatch(AuthActions.updateUser({ user: values, shouldRedirect: false, onGettingUser: closeModal }));
  };

  return (
    <CustomModal
      modal={MODALS.EDIT_NAME}
      className={styles.modalContainer}
      closeButtonClassName={styles.closeButton}
      headerClassName={styles.header}>
      <FormWrapper
        onSubmit={onSubmit}
        getComponents={getNameFields}
        getDefaultValues={getDefaultValues(currentUser)}
        getButtons={getSubmitButton(currentUserLoading || updateUserLoading)}
        formContainerClassName={styles.nameForm}
        buttonsContainerClassName={styles.fullWidth}
      />
    </CustomModal>
  );
}

export default EditNameModal;
