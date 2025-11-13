import { t as translation } from 'i18next';

import '#translations/mailing.js';
import { MAILCHIMP_TEMPLATES } from '#constants/mailchimp.js';
import { getActiveEmailsToNotify } from '#interactors/users.js';
import { mapCardsNotificationsContent } from '#mappers/mailchimp.js';
import { sendMailWithTemplate } from '#services/mailchimp.js';

export const sendCardsNotificationsEmail = async (user, notifications) => {
  const toEmailsRaw = getActiveEmailsToNotify(user);
  const toEmails = (Array.isArray(toEmailsRaw) ? toEmailsRaw : [])
    .filter(Boolean);

  // fallback: si no viene nada, usar el mail del usuario
  if (!toEmails.length && user?.email) toEmails.push(user.email);

  if (!toEmails.length) {
    const msg = `Sin destinatarios para user ${user?._id || ''} (${user?.email || 's/email'})`;
    // devolvé algo que te permita NO marcar wasNotified
    return { ok: false, error: msg };
  }

  const subject = translation('Email:cardsNotifications');
  const mergeVars = mapCardsNotificationsContent(notifications, user);

  const resp = await sendMailWithTemplate(
    toEmails,
    MAILCHIMP_TEMPLATES.CARDS_NOTIFICATIONS,
    subject,
    mergeVars
  );

  return resp;
};
