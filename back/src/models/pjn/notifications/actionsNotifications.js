import { schema as Schema } from '../../../db.js';

import { ACTIONS_NOTIFICATIONS_STATES } from '#constants/pjn/notifications.js';

export const getActionsNotificationsSchema = (isActiveDefaultValue = false) =>
  new Schema(
    {
      isActive: { type: Boolean, default: isActiveDefaultValue },
      statesToNotify: { type: [String], enum: Object.values(ACTIONS_NOTIFICATIONS_STATES) }
    },
    { _id: false, id: false }
  );
