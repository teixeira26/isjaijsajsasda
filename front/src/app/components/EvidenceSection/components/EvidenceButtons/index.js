import ButtonsContainer from '#components/ButtonsContainer';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';

import { getButtons } from './utils';

function EvidenceButtons() {
  const { openModal: openEvidenceUploadModal } = useModal(MODALS.EVIDENCE_UPLOAD_MODAL);
  const { openModal: openEvidenceReportModal } = useModal(MODALS.EVIDENCE_REPORT_MODAL);

  const buttons = getButtons({ openEvidenceUploadModal, openEvidenceReportModal });

  return (
    <ButtonsContainer
      containerClassName="flex w-full flex-row items-center justify-start gap-4 pb-8 pt-12"
      buttons={buttons}
    />
  );
}

export default EvidenceButtons;
