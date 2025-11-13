import { schema as Schema } from '../db.js';

export const leaveNoteCaseRetrySchema = new Schema(
  {
    pjnFile: { type: Schema.Types.ObjectId, ref: 'LegalCase' },
    credential: { type: Schema.Types.ObjectId, ref: 'Credential' }
  },
  { _id: false, id: false, timestamps: true }
);
