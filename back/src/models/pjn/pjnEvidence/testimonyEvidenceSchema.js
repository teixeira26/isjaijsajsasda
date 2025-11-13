import { schema as Schema } from '../../../db.js';

import witnessDataSchema from './witnessDataSchema.js';

const testimonyEvidenceSchema = new Schema(
  {
    audienceDate: Date,
    callNumber: String,
    audienceLink: String,
    extraDocumentUrl: String,
    witnessesData: [witnessDataSchema]
  },
  { _id: false }
);

export default testimonyEvidenceSchema;
