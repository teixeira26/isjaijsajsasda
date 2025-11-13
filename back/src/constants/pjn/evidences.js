import documentaryEvidenceSchema from '#models/pjn/pjnEvidence/documentaryEvidenceSchema.js';
import expertEvidenceSchema from '#models/pjn/pjnEvidence/expertEvidenceSchema.js';
import informativeEvidenceSchema from '#models/pjn/pjnEvidence/informativeEvidenceSchema.js';
import otherEvidenceSchema from '#models/pjn/pjnEvidence/otherEvidenceSchema.js';
import testimonyEvidenceSchema from '#models/pjn/pjnEvidence/testimonyEvidenceSchema.js';

export const PJN_EVIDENCE_TYPE = {
  EXPERT: 'expert',
  INFORMATIVE: 'informative',
  DOCUMENTARY: 'documentary',
  TESTIMONY: 'testimony',
  OTHER: 'other'
};

export const EXPERT_EVIDENCE_STATUS = {
  CONTESTED: 'Impugnada',
  IN_PROGRESS: 'En trámite',
  COMPLETED: 'Realizada'
};

export const INFORMATIVE_EVIDENCE_STATUS = {
  ANSWERED: 'Contestado',
  REITERATED: 'Reiterado',
  IN_PROGRESS: 'En trámite',
  CONTESTED: 'Impugnada'
};

export const OTHER_EVIDENCE_STATUS = {
  IN_PROGRESS: 'En trámite',
  FINALIZED: 'Finalizado'
};

export const DOCUMENTARY_EVIDENCE_STATUS = {};

export const TESTIMONY_EVIDENCE_STATUS = {};

export const PJN_EVIDENCE_STATUS = {
  [PJN_EVIDENCE_TYPE.EXPERT]: EXPERT_EVIDENCE_STATUS,
  [PJN_EVIDENCE_TYPE.INFORMATIVE]: INFORMATIVE_EVIDENCE_STATUS,
  [PJN_EVIDENCE_TYPE.DOCUMENTARY]: DOCUMENTARY_EVIDENCE_STATUS,
  [PJN_EVIDENCE_TYPE.TESTIMONY]: TESTIMONY_EVIDENCE_STATUS,
  [PJN_EVIDENCE_TYPE.OTHER]: OTHER_EVIDENCE_STATUS
};

export const VALID_EVIDENCE_STATES = {
  ...Object.values(PJN_EVIDENCE_TYPE).reduce(
    (acc, value) => ({ ...acc, [value]: Object.values(PJN_EVIDENCE_STATUS[value]) }),
    {}
  )
};

export const PJN_EVIDENCE_SCHEMA_PER_TYPE = {
  [PJN_EVIDENCE_TYPE.EXPERT]: expertEvidenceSchema,
  [PJN_EVIDENCE_TYPE.INFORMATIVE]: informativeEvidenceSchema,
  [PJN_EVIDENCE_TYPE.DOCUMENTARY]: documentaryEvidenceSchema,
  [PJN_EVIDENCE_TYPE.TESTIMONY]: testimonyEvidenceSchema,
  [PJN_EVIDENCE_TYPE.OTHER]: otherEvidenceSchema
};
