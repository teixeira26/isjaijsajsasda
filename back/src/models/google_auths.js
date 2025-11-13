import { schema as Schema } from '../db.js';

export default new Schema(
  {
    refresh_token: String,
    access_token: String,
    scope: String,
    token_type: String,
    expiry_date: Number
  },
  { timestamps: true, _id: false }
);
