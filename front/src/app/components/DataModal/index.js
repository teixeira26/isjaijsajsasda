import { isArray } from '@Zerf-dev/utils';

import CustomModal from '#components/CustomModal';
import { useEvidenceDataModal } from '#hooks/useEvidenceDataModal';
import { isEmptyElement } from '#utils/array';
import { MODALS } from '#redux/Modal/constants';

import Field from './Components/Field';
import Section from './Components/Section';
import styles from './styles.module.scss';

function EvidenceDataModal() {
  const { onClose, evidenceData } = useEvidenceDataModal();
  const { mainTitle, content } = evidenceData;

  return (
    <CustomModal modal={MODALS.DATA_MODAL} onClose={onClose} className={styles.container}>
      {mainTitle && <span className={styles.modalTitle}>{mainTitle.toUpperCase()}</span>}
      <div className={styles.fieldsContainer}>
        {!isEmptyElement(content) &&
          content.map(({ label, value }) =>
            isArray(value) ? (
              <Section key={value} sectionTitle={label} fields={value} />
            ) : (
              <Field key={value} label={label} value={value} />
            )
          )}
      </div>
    </CustomModal>
  );
}

export default EvidenceDataModal;
