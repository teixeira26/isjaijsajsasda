import { bool, func } from 'prop-types';
import cn from 'classnames';

import PJNModalContent from '../PJNModalContent';

import CustomModal from '#components/CustomModal';
import { MODALS } from '#redux/Modal/constants';

import { getPJNImportFileState, getErrorButtons, getImportButtons, getModalState } from './utils';
import styles from './styles.module.scss';

function PJNImportFileModal({ error, loading, success, onImport, onClose, ...props }) {
  const actions = { importAction: onImport, cancelAction: onClose };
  const states = getPJNImportFileState({
    importButtons: getImportButtons(actions),
    errorButtons: getErrorButtons(actions)
  });

  return (
    <CustomModal
      modal={MODALS.PJN_IMPORT_FILE_MODAL}
      className={styles.modalContainer}
      headerClassName={cn(styles.modalHeader, {
        [styles.modalHeaderError]: error
      })}
      onClose={onClose}
      {...props}>
      <PJNModalContent
        contentContainerClassName={styles.contentContainer}
        {...getModalState(states, { error, success, loading })}
      />
    </CustomModal>
  );
}

PJNImportFileModal.propTypes = {
  error: bool,
  isOpen: bool,
  loading: bool,
  success: bool,
  onClose: func,
  onImport: func
};

export default PJNImportFileModal;
