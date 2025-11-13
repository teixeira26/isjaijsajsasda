import { addDays, differenceInDays, endOfDay, startOfToday } from 'date-fns';
import { t as translation } from 'i18next';

import { SUBSCRIPTION_STATES } from '#constants/subscriptions.js';
import {
  FREE_TRIAL_REMINDER_LIMIT,
  MAX_REMAINING_DAYS,
  REMAINING_DAYS_TEMPLATES
} from '#constants/workspace.js';
import Workspace from '#models/workspaces.js';
import { sendMailWithTemplate } from '#services/mailchimp.js';
import User from '#models/users.js';
import { composePromises, parallelSettledTasksWithLimit } from '#utils/promises.js';

const findFreeTrialEndingWorkspaces = () =>
  Workspace.find(
    {
      subscriptionStatus: SUBSCRIPTION_STATES.FREE_TRIAL,
      freeTrialEndDate: {
        $gte: startOfToday(),
        $lte: endOfDay(addDays(startOfToday(), MAX_REMAINING_DAYS))
      }
    },
    { freeTrialEndDate: true, owner: true }
  ).lean();

const sendFreeTrialEndReminder = async workspace => {
  const remainingDays = differenceInDays(workspace.freeTrialEndDate, startOfToday());
  const template = REMAINING_DAYS_TEMPLATES[remainingDays];
  if (template) {
    const user = await User.findById(workspace.owner, { name: true, email: true }).lean();
    await sendMailWithTemplate([user.email], template, translation('Email:freeTrialEndReminder'), [
      { name: 'username', content: user.name }
    ]);
  }
};

export const sendFreeTrialEndReminders = composePromises([
  findFreeTrialEndingWorkspaces,
  workspaces =>
    parallelSettledTasksWithLimit(
      workspaces.map(workspace => () => sendFreeTrialEndReminder(workspace)),
      FREE_TRIAL_REMINDER_LIMIT,
      'sendReminders'
    )
]);
