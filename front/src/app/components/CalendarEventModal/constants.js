import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

export const EVIDENCE_MAPPER_BY_TYPE = {
  [EVIDENCES_TYPE.EXPERT]: legalEvidence => `[${legalEvidence?.type}] ${legalEvidence?.points}`,
  [EVIDENCES_TYPE.INFORMATIVE]: legalEvidence => `[${legalEvidence?.addressee}] ${legalEvidence?.order}`,
  [EVIDENCES_TYPE.TESTIMONY]: legalEvidence =>
    `[${legalEvidence?.callNumber}] ${legalEvidence?.witnessesNames}`,
  [EVIDENCES_TYPE.OTHER]: legalEvidence => legalEvidence?.detail,
  [EVIDENCES_TYPE.DOCUMENTARY]: legalEvidence => legalEvidence?.detail
};
