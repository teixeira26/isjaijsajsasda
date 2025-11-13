import { schema as Schema } from '../../../db.js';

import expertDataSchema from './expertDataSchema.js';

const expertEvidenceSchema = new Schema(
  {
    type: String,
    points: String,
    expertData: expertDataSchema,
    expertiseObjection: String
  },
  { typeKey: '$type', _id: false }
);

export default expertEvidenceSchema;
