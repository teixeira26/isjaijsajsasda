import { schema as Schema, mongoose } from '../../db.js';

import { decodeUnicode } from '#helpers/string.js';

export const interveningProsecutorSchema = new Schema(
  {
    prosecution: { type: String, get: decodeUnicode },
    prosecutor: { type: String, get: decodeUnicode },
    fiscalia: { type: String, get: decodeUnicode },
    name: { type: String, get: decodeUnicode },
    iej: { type: String, get: decodeUnicode },
    pjnFile: { type: Schema.Types.ObjectId, ref: 'LegalCase' }
  },
  { timestamps: true }
);

export const PjnProsecutor = mongoose.model('PjnProsecutor', interveningProsecutorSchema, 'pjnprosecutors');
