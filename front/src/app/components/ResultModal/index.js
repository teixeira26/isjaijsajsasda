import cn from 'classnames';
import { arrayOf, elementType, string } from 'prop-types';

import PJNModalContent from '../PJNModalContent';

import CustomModal from '#components/CustomModal';
import { useModal } from '#hooks/useModal';
import { buttonPropTypes } from '#propTypes/buttons';
import { MODALS } from '#redux/Modal/constants';

import styles from './styles.module.scss';

function ResultModal({
  message,
  messageClassName,
  buttons,
  Icon,
  iconCassName,
  headerClassName,
  contentContainerClassName,
  ...props
}) {
  const { isOpen } = useModal(MODALS.RESULT_MODAL);

  return (
    <CustomModal
      modal={MODALS.RESULT_MODAL}
      className={styles.modalContainer}
      headerClassName={cn(styles.modalHeader, headerClassName)}
      isOpen={isOpen}
      {...props}>
      <PJNModalContent
        message={message}
        messageClassName={messageClassName}
        Icon={Icon}
        iconClassName={iconCassName}
        buttons={buttons}
        contentContainerClassName={cn(styles.contentContainer, contentContainerClassName)}
      />
    </CustomModal>
  );
}

ResultModal.propTypes = {
  buttons: arrayOf(buttonPropTypes),
  contentContainerClassName: string,
  headerClassName: string,
  Icon: elementType,
  iconCassName: string,
  message: string,
  messageClassName: string
};

export default ResultModal;
