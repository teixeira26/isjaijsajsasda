import { schema as Schema } from '../../../db.js';

import { emailSchema } from '#models/email.js';

const expertDataSchema = new Schema(
  {
    nameAndSurname: String,
    email: emailSchema,
    contactNumber: String,
    freeField: String
  },
  { _id: false }
);

export default expertDataSchema;
