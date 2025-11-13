import { func } from 'prop-types';

import Row from '#components/Row';
import { useEvidenceDataModal } from '#hooks/useEvidenceDataModal';
import { useDeleteEvidence } from '#hooks/useDeleteEvidence';
import { useUpdateEvidence } from '#hooks/useUpdateEvidence';
import { extra } from '#propTypes/evidenceFiles';
import { defaultFunction } from '#utils/functions';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import { getExtraEvidenceItems } from './utils';

function ExtraEvidenceRow({ id, type, detail, part, state, pdfUrl, getFiles, ...rowProps }) {
  const { setEvidenceData } = useEvidenceDataModal();
  const onDelete = useDeleteEvidence({ evidenceId: id, getFiles });
  const onEdit = useUpdateEvidence({
    evidence: { id, type, detail, part, state, pdfUrl, evidenceType: EVIDENCES_TYPE.OTHER },
    getFiles
  });
  const rowItems = getExtraEvidenceItems({
    type,
    detail,
    part,
    state,
    pdfUrl,
    setEvidenceData,
    onDelete,
    onEdit
  });

  return <Row rowItems={rowItems} {...rowProps} />;
}

ExtraEvidenceRow.propTypes = {
  ...extra,
  getFiles: func
};

ExtraEvidenceRow.defaultProp = {
  getFiles: defaultFunction
};

export default ExtraEvidenceRow;
