import { schema as Schema } from '../db.js';

import { emailSchema } from './email.js';

const emailToNotifySchema = new Schema(
  {
    email: emailSchema,
    isActive: { type: Boolean, default: true }
  },
  { _id: false, id: false }
);

export default emailToNotifySchema;
