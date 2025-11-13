import { schema as Schema } from '../../../db.js';

const documentaryEvidenceSchema = new Schema({ detail: String }, { _id: false });

export default documentaryEvidenceSchema;
