import { func } from 'prop-types';

import Row from '#components/Row';
import { useDeleteEvidence } from '#hooks/useDeleteEvidence';
import { useEvidenceDataModal } from '#hooks/useEvidenceDataModal';
import { useUpdateEvidence } from '#hooks/useUpdateEvidence';
import { documentary } from '#propTypes/evidenceFiles';
import { defaultFunction } from '#utils/functions';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import { getDocumentaryEvidenceItems } from './utils';

function DocumentaryEvidenceRow({ id, detail, part, pdfUrl, getFiles, ...rowProps }) {
  const { setEvidenceData } = useEvidenceDataModal();
  const onDelete = useDeleteEvidence({ evidenceId: id, getFiles });
  const onEdit = useUpdateEvidence({
    evidence: { id, detail, part, pdfUrl, evidenceType: EVIDENCES_TYPE.DOCUMENTARY },
    getFiles
  });
  const rowItems = getDocumentaryEvidenceItems({ detail, part, pdfUrl, setEvidenceData, onDelete, onEdit });

  return <Row rowItems={rowItems} {...rowProps} />;
}

DocumentaryEvidenceRow.propTypes = {
  ...documentary,
  getFiles: func
};

DocumentaryEvidenceRow.defaultProp = {
  getFiles: defaultFunction
};

export default DocumentaryEvidenceRow;
