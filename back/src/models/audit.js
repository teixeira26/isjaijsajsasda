import { schema as Schema, mongoose } from '../db.js';

import { AUDIT_TYPES } from '#constants/audit.js';

const AuditSchema = new Schema(
  {
    message: String,
    type: { type: String, enum: Object.values(AUDIT_TYPES) },
    unresolved: { type: Boolean, default: true }
  },
  { timestamps: true }
);

const Audit = mongoose.model('Audit', AuditSchema);

export default Audit;
