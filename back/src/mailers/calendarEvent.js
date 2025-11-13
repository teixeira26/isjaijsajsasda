import { t as translation } from 'i18next';

import '#translations/mailing.js';
import { MAILCHIMP_TEMPLATES } from '#constants/mailchimp.js';
import { getActiveEmailsToNotify } from '#interactors/users.js';
import { mapCalendarEventContent } from '#mappers/mailchimp.js';
import { sendMailWithTemplate } from '#services/mailchimp.js';
import LegalCase from '#models/cases.js';
import User from '#models/users.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import { composePromises } from '#utils/promises.js';
import { getDifferenceBetweenDatesLabel } from '#utils/date/index.js';
import Task from '#models/tasks.js';

const getCalendarEventFields = taskId =>
  composePromises([
    () => Task.findById(taskId),
    task =>
      Promise.all([
        User.find({ _id: { $in: task?.assignees } }),
        LegalCase.findById(task?.legalCase),
        PjnAction.findById(task?.legalAction)
      ]).then(results => [task, ...results])
  ])();

export const sendTaskReminderEmails = taskId => () =>
  getCalendarEventFields(taskId).then(([task, assignees, legalCase, legalAction]) =>
    Promise.all(
      assignees.map(assignee =>
        sendMailWithTemplate(
          getActiveEmailsToNotify(assignee),
          MAILCHIMP_TEMPLATES.TASK_REMINDER,
          translation('Email:calendarEventNotifications', {
            name: assignee.name,
            remainingTime: getDifferenceBetweenDatesLabel(task.startDate, task.reminder)
          }),
          mapCalendarEventContent(task?.toObject() || task, legalCase, legalAction, assignee)
        )
      )
    )
  );
