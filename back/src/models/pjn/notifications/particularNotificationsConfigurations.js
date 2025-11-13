/* eslint-disable id-length */
import { schema as Schema } from '../../../db.js';

import { ACTIONS_NOTIFICATIONS_STATES } from '#constants/pjn/notifications.js';

export const particularNotificationsConfigSchema = new Schema({
  _id: { type: Schema.Types.ObjectId, ref: 'LegalCase' },
  cardNotificationIsActive: { type: Boolean, default: true },
  leaveNoteNotificationIsActive: { type: Boolean, default: true },
  actionNotificationsStatesToNotify: [{ type: String, enum: Object.values(ACTIONS_NOTIFICATIONS_STATES) }]
});
