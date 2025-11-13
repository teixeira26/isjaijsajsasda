import { schema as Schema, mongoose } from '../../db.js';

import { decodeUnicode } from '#helpers/string.js';

export const interveningParticipantSchema = new Schema(
  {
    type: String,
    name: { $type: String, get: decodeUnicode },
    emails: [
      {
        email: String,
        workspace: { $type: Schema.Types.ObjectId, ref: 'Workspace' }
      }
    ],
    contacts: [
      {
        contact: String,
        workspace: { $type: Schema.Types.ObjectId, ref: 'Workspace' }
      }
    ],
    pjnFile: { $type: Schema.Types.ObjectId, ref: 'LegalCase' },
    parentRow: { $type: Schema.Types.ObjectId, ref: 'PjnParticipant' }
  },
  { typeKey: '$type', timestamps: true }
);

export const PjnParticipant = mongoose.model('PjnParticipant', interveningParticipantSchema);
