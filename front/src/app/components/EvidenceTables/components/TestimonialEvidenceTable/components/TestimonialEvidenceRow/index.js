import { func } from 'prop-types';
import { useMemo } from 'react';
import { useParams } from 'react-router-dom';

import Row from '#components/Row';
import { useDeleteEvidence } from '#hooks/useDeleteEvidence';
import { useEvidenceDataModal } from '#hooks/useEvidenceDataModal';
import { useUpdateEvidence } from '#hooks/useUpdateEvidence';
import { testimonial } from '#propTypes/evidenceFiles';
import { defaultFunction } from '#utils/functions';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';
import { getCapitalizePartName } from '#models/evidence';

import { getTestimonialEvidenceItems } from './utils';

function TestimonialEvidenceRow({
  id,
  audienceDate,
  witnessesData,
  callNumber,
  audienceLink,
  pdfUrl,
  extraDocumentUrl,
  getFiles,
  ...rowProps
}) {
  const mappedWitnessData = useMemo(
    () =>
      witnessesData.map(witness => ({
        ...witness,
        part: getCapitalizePartName({ part: witness.part })
      })),
    [witnessesData]
  );
  const { id: fileId } = useParams();

  const { setEvidenceData } = useEvidenceDataModal();
  const onDelete = useDeleteEvidence({ evidenceId: id, getFiles });
  const onEdit = useUpdateEvidence({
    evidence: {
      id,
      audienceDate,
      witnessesData: mappedWitnessData,
      callNumber,
      audienceLink,
      pdfUrl,
      extraDocumentUrl,
      evidenceType: EVIDENCES_TYPE.TESTIMONY
    },
    getFiles
  });

  const rowItems = getTestimonialEvidenceItems({
    audienceDate,
    callNumber,
    audienceLink,
    pdfUrl,
    setEvidenceData,
    witnessesData: mappedWitnessData,
    onDelete,
    extraDocumentUrl,
    onEdit,
    fileId
  });
  return <Row rowItems={rowItems} {...rowProps} />;
}

TestimonialEvidenceRow.propTypes = {
  ...testimonial,
  getFiles: func
};

TestimonialEvidenceRow.defaultProp = {
  getFiles: defaultFunction
};

export default TestimonialEvidenceRow;
