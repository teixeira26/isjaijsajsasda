import { schema as Schema } from '../../db.js';

import { enableGetters } from '#utils/mongoose.js';
import { PJN_FILE_STATUS } from '#constants/pjn/files.js';
import { decodeUnicode } from '#helpers/string.js';

export const pjnFileSchema = new Schema(
  {
    number: String,
    jurisdiction: String,
    status: { type: String, enum: Object.values(PJN_FILE_STATUS) },
    dependence: { type: String, get: decodeUnicode },
    cover: { type: String, get: decodeUnicode },
    lastAction: Date,
    lastNote: Date,
    involvedFiles: [{ type: Schema.Types.ObjectId, ref: 'LegalCase' }],
    leaveNote: { type: Boolean, default: false },
    leaveNoteRetry: { type: Boolean, default: false },
    notesImported: { type: Boolean, default: false },
    actionsImported: { type: Boolean, default: false },
    lastActionsUpdateDate: Date
  },
  { _id: false, id: false, ...enableGetters }
);
