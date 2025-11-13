import { func } from 'prop-types';

import Row from '#components/Row';
import { useEvidenceDataModal } from '#hooks/useEvidenceDataModal';
import { useDeleteEvidence } from '#hooks/useDeleteEvidence';
import { useUpdateEvidence } from '#hooks/useUpdateEvidence';
import { informative } from '#propTypes/evidenceFiles';
import { defaultFunction } from '#utils/functions';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import { getInformativeEvidenceItems } from './utils';

function InformativeEvidenceRow({
  id,
  addressee,
  order,
  part,
  state,
  pdfUrl,
  bodyPdfUrl,
  getFiles,
  ...rowProps
}) {
  const { setEvidenceData } = useEvidenceDataModal();
  const onDelete = useDeleteEvidence({ evidenceId: id, getFiles });
  const onEdit = useUpdateEvidence({
    evidence: {
      addressee,
      order,
      part,
      state,
      pdfUrl,
      bodyPdfUrl,
      evidenceType: EVIDENCES_TYPE.INFORMATIVE,
      id
    },
    getFiles
  });
  const rowItems = getInformativeEvidenceItems({
    addressee,
    order,
    part,
    state,
    pdfUrl,
    bodyPdfUrl,
    setEvidenceData,
    onDelete,
    onEdit
  });
  return <Row rowItems={rowItems} {...rowProps} />;
}

InformativeEvidenceRow.propTypes = {
  ...informative,
  getFiles: func
};

InformativeEvidenceRow.defaultProp = {
  getFiles: defaultFunction
};

export default InformativeEvidenceRow;
