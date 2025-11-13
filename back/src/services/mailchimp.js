import mailchimp from '@mailchimp/mailchimp_transactional';

import { getToArrayForMultipleEmail } from '#mappers/mailchimp.js';
import { createService } from '#utils/services/index.js';
import { SERVICES } from '#constants/services.js';

const getMailchimpClient = () => mailchimp(process.env.MAILCHIMP_API_KEY);

const sendMailWithTemplateService = (emails, template, subject, content = [{}]) => {
  const messageWithTemplate = {
    template_name: template,
    template_content: [{}],
    message: {
      from_email: process.env.MAILCHIMP_EMAIL_FROM,
      from_name: process.env.MAILCHIMP_NAME_FROM,
      subject,
      to: getToArrayForMultipleEmail(emails),
      merge_language: 'handlebars',
      global_merge_vars: content
    }
  };
  return getMailchimpClient().messages.sendTemplate(messageWithTemplate);
};

export const sendMailWithTemplate = (emails, template, subject, content = [{}]) =>
  createService({
    functions: [
      () => Promise.resolve(sendMailWithTemplateService(emails, template, subject, content)),
      data => ({ ok: true, data })
    ],
    service: SERVICES.MAILCHIMP
  });
