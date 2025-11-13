import { mongoose, schema as Schema } from '../../db.js';

import { decodeUnicode } from '#helpers/string.js';

export const pjnNoteSchema = new Schema(
  {
    date: Date,
    intervener: { type: String, get: decodeUnicode },
    detail: { type: String, get: decodeUnicode },
    pjnFile: { type: Schema.Types.ObjectId, ref: 'LegalCase' }
  },
  { timestamps: true }
);

export const PjnNote = mongoose.model('PjnNote', pjnNoteSchema);
