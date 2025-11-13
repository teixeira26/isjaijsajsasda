import { arrayOf, string } from 'prop-types';
import cn from 'classnames';

import { useModal } from '#hooks/useModal';
import CustomModal from '#components/CustomModal';
import { ReactComponent as CloseIcon } from '#assets/close.svg';
import ButtonsContainer from '#components/ButtonsContainer';
import { isEmptyElement } from '#utils/array';
import { buttonPropTypes } from '#propTypes/buttons';

import styles from './styles.module.scss';

function CredentialResultModal({
  buttons,
  modalName,
  title,
  subtitle,
  bodyText,
  bodyTextClassName,
  contentContainerClassName,
  containerClassName
}) {
  const { isOpen } = useModal(modalName);
  return (
    <CustomModal
      closeButtonClassName={styles.closeButton}
      modal={modalName}
      className={cn(styles.modalContainer, containerClassName)}
      headerClassName={styles.modalHeader}
      CustomCloseIcon={() => <CloseIcon className={styles.closeIcon} />}
      isOpen={isOpen}>
      <div className={cn(styles.contentContainer, contentContainerClassName)}>
        <div className={styles.modalHeaderText}>
          <span className={styles.titleText}>{title}</span>
          <span className={styles.subtitleText}>{subtitle}</span>
        </div>
        {bodyText && <span className={bodyTextClassName}>{bodyText}</span>}
        {!isEmptyElement(buttons) && (
          <ButtonsContainer containerClassName={styles.buttonsContainer} buttons={buttons} />
        )}
      </div>
    </CustomModal>
  );
}

CredentialResultModal.propTypes = {
  bodyText: string,
  bodyTextClassName: string,
  buttons: arrayOf(buttonPropTypes),
  containerClassName: string,
  contentContainerClassName: string,
  modalName: string,
  subtitle: string,
  title: string
};

export default CredentialResultModal;
