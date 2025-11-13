import { createScript } from './script.js';

import { sendFreeTrialEndReminders } from '#interactors/emails.js';

createScript('send free trial end reminder', sendFreeTrialEndReminders);
