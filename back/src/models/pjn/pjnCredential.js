import { schema as Schema } from '../../db.js';

const pjnCredentialSchema = new Schema(
  {
    username: String,
    password: String,
    active: { type: Boolean, default: false }
  },
  { _id: false }
);

export default pjnCredentialSchema;
