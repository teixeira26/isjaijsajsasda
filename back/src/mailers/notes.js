import { t as translation } from 'i18next';

import '#translations/mailing.js';
import { MAILCHIMP_TEMPLATES } from '#constants/mailchimp.js';
import { getActiveEmailsToNotify } from '#interactors/users.js';
import { mapNoteEmailContent, mapNoteErrorEmailContent } from '#mappers/mailchimp.js';
import { sendMailWithTemplate } from '#services/mailchimp.js';

export const sendNotesEmail = (user, noteLeftSuccessfullyCases, inLetterCases) =>
  sendMailWithTemplate(
    getActiveEmailsToNotify(user),
    MAILCHIMP_TEMPLATES.NOTES_EMAIL,
    translation('Email:noteEmail'),
    mapNoteEmailContent(noteLeftSuccessfullyCases, inLetterCases, user.name)
  );

export const sendNotesErrorEmail = (user, legalCases, isRetry = false) =>
  sendMailWithTemplate(
    getActiveEmailsToNotify(user),
    MAILCHIMP_TEMPLATES.NOTES_ERROR_EMAIL,
    translation('Email:noteErrorEmail'),
    mapNoteErrorEmailContent(legalCases, user.name, isRetry)
  );
