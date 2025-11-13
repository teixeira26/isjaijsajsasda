import { schema as Schema, mongoose } from '../../../db.js';

import documentaryEvidenceSchema from './documentaryEvidenceSchema.js';
import expertEvidenceSchema from './expertEvidenceSchema.js';
import informativeEvidenceSchema from './informativeEvidenceSchema.js';
import otherEvidenceSchema from './otherEvidenceSchema.js';
import testimonyEvidenceSchema from './testimonyEvidenceSchema.js';

import { PJN_EVIDENCE_TYPE, VALID_EVIDENCE_STATES } from '#constants/pjn/evidences.js';
import { addDiscriminatorTo, createSchemaWithDiscriminator } from '#utils/mongoose.js';

function validEvidenceSatusValidation(value) {
  const validStates = VALID_EVIDENCE_STATES?.[this?.evidenceType?.type];
  return !validStates || validStates.includes(value);
}

export const pjnEvidenceSchema = new Schema(
  {
    part: { type: Schema.Types.ObjectId, ref: 'PjnParticipant' },
    state: {
      type: String,
      validate: [validEvidenceSatusValidation]
    },
    pdfUrl: String,
    evidenceType: createSchemaWithDiscriminator(),
    pjnFile: { type: Schema.Types.ObjectId, ref: 'LegalCase' },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' }
  },
  { timestamps: true }
);

const addDiscriminatorToEvidenceType = addDiscriminatorTo(pjnEvidenceSchema, 'evidenceType');
addDiscriminatorToEvidenceType(PJN_EVIDENCE_TYPE.EXPERT, 'typeFields', expertEvidenceSchema);
addDiscriminatorToEvidenceType(PJN_EVIDENCE_TYPE.INFORMATIVE, 'typeFields', informativeEvidenceSchema);
addDiscriminatorToEvidenceType(PJN_EVIDENCE_TYPE.DOCUMENTARY, 'typeFields', documentaryEvidenceSchema);
addDiscriminatorToEvidenceType(PJN_EVIDENCE_TYPE.TESTIMONY, 'typeFields', testimonyEvidenceSchema);
addDiscriminatorToEvidenceType(PJN_EVIDENCE_TYPE.OTHER, 'typeFields', otherEvidenceSchema);

export const PjnEvidence = mongoose.model('PjnEvidence', pjnEvidenceSchema);
