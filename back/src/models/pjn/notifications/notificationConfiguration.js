import { schema as Schema } from '../../../db.js';

import { getActionsNotificationsSchema } from './actionsNotifications.js';

import { CARDS_NOTIFICATIONS_ID } from '#constants/pjn/notifications.js';

export const notificationConfigSchema = new Schema(
  {
    cardsNotifications: {
      type: String,
      enum: Object.values(CARDS_NOTIFICATIONS_ID),
      default: CARDS_NOTIFICATIONS_ID.NOTIFY_ALL_CARDS
    },
    actionsNotifications: {
      allFiles: getActionsNotificationsSchema(true),
      favouriteFiles: getActionsNotificationsSchema()
    },
    leaveNoteNotificationIsActive: { type: Boolean, default: true }
  },
  { _id: false, id: false }
);
