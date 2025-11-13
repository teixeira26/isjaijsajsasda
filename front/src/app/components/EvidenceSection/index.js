import { useState } from 'react';
import { useParams } from 'react-router';
import { useDispatch } from 'react-redux';

import EvidenceReportModal from '../EvidenceReportModal';

import EvidenceTables from '#components/EvidenceTables';
import EvidenceUploadModal from '#components/EvidenceUploadModal';
import EvidenceDataModal from '#components/DataModal';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';
import { useMount } from '#hooks/useMount';
import { CASES_TYPES, LIST_FIELD_TYPE } from '#constants/legalCases';
import LegalCasesActions from '#redux/LegalCases/actions';

import EvidenceButtons from './components/EvidenceButtons';

function EvidenceSection() {
  const dispatch = useDispatch();
  const { id } = useParams();

  const [evidenceType, setEvidenceType] = useState(EVIDENCES_TYPE.EXPERT);
  const { isOpen } = useModal(MODALS.EVIDENCE_UPLOAD_MODAL);
  const { isOpen: isOpenReport } = useModal(MODALS.EVIDENCE_REPORT_MODAL);

  useMount(() => {
    dispatch(
      LegalCasesActions.getLegalCaseListField({
        id,
        caseType: CASES_TYPES.PJN_FILE,
        listFieldType: LIST_FIELD_TYPE.PARTICIPANTS
      })
    );
  });

  return (
    <div className="w-full bg-table-row px-6">
      <EvidenceButtons />
      <div className="my-4 h-0 w-full border border-solid border-neutral-300" />
      <div className="w-full">
        <EvidenceTables selectedTable={evidenceType} setSelectedTable={setEvidenceType} />
      </div>
      {isOpen && <EvidenceUploadModal tableEvidenceType={evidenceType} />}
      {isOpenReport && <EvidenceReportModal />}
      <EvidenceDataModal />
    </div>
  );
}

export default EvidenceSection;
