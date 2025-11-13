import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

import { getOptions } from './utils';
import ExpertReportTable from './components/ExpertReportTable';
import InformativeEvidenceTable from './components/InformativeEvidenceTable';
import DocumentaryEvidenceTable from './components/DocumentaryEvidenceTable';
import TestimonialEvidenceTable from './components/TestimonialEvidenceTable';
import ExtraEvidenceTable from './components/ExtraEvidenceTable';

export const EVIDENCE_TABLES = {
  [EVIDENCES_TYPE.EXPERT]: <ExpertReportTable />,
  [EVIDENCES_TYPE.INFORMATIVE]: <InformativeEvidenceTable />,
  [EVIDENCES_TYPE.DOCUMENTARY]: <DocumentaryEvidenceTable />,
  [EVIDENCES_TYPE.TESTIMONY]: <TestimonialEvidenceTable />,
  [EVIDENCES_TYPE.OTHER]: <ExtraEvidenceTable />
};

export const EVIDENCE_TABLE_OPTIONS = getOptions('EvidenceTables', EVIDENCES_TYPE);
