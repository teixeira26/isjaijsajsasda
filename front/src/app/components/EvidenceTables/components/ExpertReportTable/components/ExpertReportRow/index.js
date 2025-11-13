import { func } from 'prop-types';

import Row from '#components/Row';
import { useEvidenceDataModal } from '#hooks/useEvidenceDataModal';
import { useDeleteEvidence } from '#hooks/useDeleteEvidence';
import { useUpdateEvidence } from '#hooks/useUpdateEvidence';
import { expert } from '#propTypes/evidenceFiles';
import { defaultFunction } from '#utils/functions';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import { getExpertReportItems } from './utils';

function ExpertReportRow({
  id,
  points,
  type,
  part,
  state,
  pdfUrl,
  expertData,
  expertiseObjection,
  getFiles,
  ...rowProps
}) {
  const { setEvidenceData } = useEvidenceDataModal();
  const onDelete = useDeleteEvidence({ evidenceId: id, getFiles });
  const onEdit = useUpdateEvidence({
    evidence: {
      id,
      part,
      state,
      type,
      points,
      pdfUrl,
      expertData,
      expertiseObjection,
      evidenceType: EVIDENCES_TYPE.EXPERT
    },
    getFiles
  });
  const rowItems = getExpertReportItems({
    points,
    type,
    part,
    state,
    pdfUrl,
    expertiseObjection,
    setEvidenceData,
    expertData,
    onDelete,
    onEdit
  });

  return <Row rowItems={rowItems} {...rowProps} />;
}

ExpertReportRow.propTypes = {
  ...expert,
  getFiles: func
};

ExpertReportRow.defaultProp = {
  getFiles: defaultFunction
};

export default ExpertReportRow;
