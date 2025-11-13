import { schema as Schema } from '../../db.js';

export default new Schema(
  {
    type: String,
    description: String
  },
  { timestamps: false, _id: false }
);
