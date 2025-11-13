import { schema as Schema } from '../db.js';

export const inviteIdSchema = new Schema(
  {
    uuid: { type: String, required: true },
    email: { type: String, required: true },
    role: { type: String, required: true }
  },
  { timestamps: true, _id: false }
);
