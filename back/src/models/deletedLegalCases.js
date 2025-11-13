import { schema as Schema, mongoose } from '../db.js';

import caseCredentialSchema from './casesCredential.js';

const deletedLegalCaseSchema = new Schema(
  {
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    legalCase: { type: Schema.Types.ObjectId, ref: 'LegalCase' },
    credentials: { type: [caseCredentialSchema], default: [] },
    hasBeenProcessed: { type: Boolean, default: false }
  },
  { timestamps: true }
);
const DeletedLegalCase = mongoose.model('DeletedLegalCase', deletedLegalCaseSchema);
export default DeletedLegalCase;
