import { schema as Schema, mongoose } from '../../db.js';

import { decodeUnicode } from '#helpers/string.js';

export const interveningExpertSchema = new Schema(
  {
    profession: { type: String, get: decodeUnicode },
    name: { type: String, get: decodeUnicode },
    emails: [
      {
        email: String,
        workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' }
      }
    ],
    contacts: [
      {
        contact: String,
        workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' }
      }
    ],
    pjnFile: { type: Schema.Types.ObjectId, ref: 'LegalCase' }
  },
  { timestamps: true }
);

export const PjnExpert = mongoose.model('PjnExpert', interveningExpertSchema);
