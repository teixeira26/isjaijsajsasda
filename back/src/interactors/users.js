import { t as translation } from 'i18next';

import '#translations/mailing.js';
import { MAILCHIMP_TEMPLATES } from '#constants/mailchimp.js';
import User from '#models/users.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { sendMailWithTemplate } from '#services/mailchimp.js';
import { mapRoleAssignmentContent, mapWelcomeContent } from '#mappers/mailchimp.js';

export const findUserByIdAndUpdate = (user, updatedFields, isNew = false) =>
  findEntityByIdAndUpdate(user, updatedFields, User, isNew);

export const getActiveEmailsToNotify = user =>
  user?.role?.roleFields?.emailsToNotify
    ?.filter(emailToNotify => emailToNotify?.isActive)
    .map(emailToNotify => emailToNotify?.email);

export const sendRoleAssignmentEmail = (user, assignerName, assignerSurname) =>
  sendMailWithTemplate(
    [user.email],
    MAILCHIMP_TEMPLATES.ROLE_ASSIGNMENT,
    translation('Email:roleAssignment'),
    mapRoleAssignmentContent(assignerName, assignerSurname, user?.role?.type)
  ).then(() => user);

export const sendUserWelcomeEmail = ({ email, name }) =>
  sendMailWithTemplate(
    [email],
    MAILCHIMP_TEMPLATES.PRESENTATION,
    translation('Email:welcomeToUbuntulaw'),
    mapWelcomeContent(name)
  );
