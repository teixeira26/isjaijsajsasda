import { schema as Schema } from '../../../db.js';

const witnessDataSchema = new Schema(
  {
    nameAndSurname: String,
    address: String,
    office: String,
    diligenceStatus: String,
    part: { type: Schema.Types.ObjectId, ref: 'PjnParticipant' }
  },
  { _id: false }
);

export default witnessDataSchema;
