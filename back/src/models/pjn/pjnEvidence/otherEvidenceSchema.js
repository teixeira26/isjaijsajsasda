import { schema as Schema } from '../../../db.js';

const otherEvidenceSchema = new Schema(
  {
    detail: String,
    type: String
  },
  { _id: false }
);

export default otherEvidenceSchema;
