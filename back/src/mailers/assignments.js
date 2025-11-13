import { t as translation } from 'i18next';

import '#translations/mailing.js';
import { MAILCHIMP_TEMPLATES } from '#constants/mailchimp.js';
import User from '#models/users.js';
import { sendMailWithTemplate } from '#services/mailchimp.js';
import { mapLegalCaseAssignmentContent, mapTaskAssignmentContent } from '#mappers/mailchimp.js';
import LegalCase from '#models/cases.js';

export const sendLegalCaseAssignmentEmail = async (legalCaseId, user, assigneeId) => {
  const assignee = await User.findById(assigneeId);
  const legalCase = await LegalCase.findById(legalCaseId);

  return sendMailWithTemplate(
    [assignee.email],
    MAILCHIMP_TEMPLATES.LEGAL_CASE_ASSIGNMENT,
    translation('Email:legalCaseAssignation'),
    mapLegalCaseAssignmentContent(legalCase, user)
  );
};

export const sendTaskAssignmentEmail = (task, user, assigneeIds) =>
  User.find({ _id: { $in: assigneeIds } }).then(assignees =>
    sendMailWithTemplate(
      assignees.map(({ email }) => email),
      MAILCHIMP_TEMPLATES.TASK_ASSIGNMENT,
      translation('Email:taskAssignation'),
      mapTaskAssignmentContent(task, user)
    )
  );
