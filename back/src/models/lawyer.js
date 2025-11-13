import { schema as Schema } from '../db.js';

import { notificationConfigSchema } from './pjn/notifications/notificationConfiguration.js';
import emailToNotifySchema from './emailToNotify.js';

import { enableGetters } from '#utils/mongoose.js';

const lawyerSchema = new Schema(
  {
    emailsToNotify: [emailToNotifySchema],
    favoriteCases: [{ type: Schema.Types.ObjectId, ref: 'LegalCase' }],
    notificationsConfiguration: notificationConfigSchema
  },
  { _id: false, id: false, ...enableGetters }
);

export default lawyerSchema;
