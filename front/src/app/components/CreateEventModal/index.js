import ButtonsContainer from '#components/ButtonsContainer';
import CustomModal from '#components/CustomModal';
import { MODALS } from '#redux/Modal/constants';

import styles from './styles.module.scss';
import { useCreateEventModal } from './hooks';

function CreateEventModal({ ...props }) {
  const { buttons, components, formProps, onClose } = useCreateEventModal();

  return (
    <CustomModal
      className={styles.modal}
      modal={MODALS.CREATE_EVENT}
      shouldCloseOnOverlayClick={false}
      hideCloseButton
      onClose={onClose}
      {...props}>
      <form className={styles.scrollableContainer}>
        {components.map(
          ({ id, Input, hide, ...componentProps }) =>
            !hide && <Input key={id} {...componentProps} {...formProps} />
        )}
      </form>
      <ButtonsContainer containerClassName={styles.buttonsContainer} buttons={buttons} />
    </CustomModal>
  );
}

export default CreateEventModal;
