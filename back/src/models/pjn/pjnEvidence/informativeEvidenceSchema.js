import { schema as Schema } from '../../../db.js';

const informativeEvidenceSchema = new Schema(
  {
    addressee: String,
    order: String,
    bodyPdfUrl: String
  },
  { _id: false }
);

export default informativeEvidenceSchema;
