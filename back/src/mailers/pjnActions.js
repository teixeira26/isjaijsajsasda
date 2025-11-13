import { t as translation } from 'i18next';
import '#translations/mailing.js';
import { removeDuplicates } from '@Zerf-dev/utils';

import { MAILCHIMP_TEMPLATES } from '#constants/mailchimp.js';
import { getActiveEmailsToNotify } from '#interactors/users.js';
import { sendMailWithTemplate } from '#services/mailchimp.js';
import LegalCase from '#models/cases.js';
import { buildDateDDMMYYY } from '#utils/date/index.js';
import { getPdfLocalUrl } from '#utils/pdf.js';
import { ENTITIES_WITH_PDF } from '#constants/files.js';
import { composePromises } from '#utils/promises.js';
import User from '#models/users.js';
import { mapActionMentionContent } from '#mappers/mailchimp.js';

const getCardsNotificationsContent = (user, actions) => {
  const filesIds = removeDuplicates(actions.map(action => action.pjnFile));
  return LegalCase.find({ _id: { $in: filesIds } }).then(files => [
    {
      name: 'username',
      content: user.name
    },
    {
      name: 'files',
      content: files.map(file => ({
        fileNumber: file?.caseType?.typeFields?.number,
        fileCover: file?.caseType?.typeFields?.cover,
        actions: actions
          .filter(action => action.pjnFile.equals(file.id))
          .map(action => ({
            actionDetail: action.description,
            actionDate: action.loadDate && buildDateDDMMYYY(action.loadDate),
            pdfUrl:
              getPdfLocalUrl({
                pdfUrl: action?.pdfUrl,
                entity: ENTITIES_WITH_PDF.ACTIONS,
                // eslint-disable-next-line no-underscore-dangle
                entityId: action?._id
              }) || ''
          }))
      }))
    }
  ]);
};

export const sendActionsNotificationsEmail = (user, actions) =>
  getCardsNotificationsContent(user, actions).then(content =>
    sendMailWithTemplate(
      getActiveEmailsToNotify(user),
      MAILCHIMP_TEMPLATES.ACTIONS_NOTIFICATIONS,
      translation('Email:actionsNotifications'),
      content
    ).then(() => Promise.resolve(actions))
  );

export const sendActionsMentionsEmail = (user, action, comment) =>
  LegalCase.findById(action.pjnFile).then(file =>
    Promise.all(
      comment?.mentions?.map(mention =>
        composePromises([
          () => User.findById(mention),
          mentionedUser =>
            sendMailWithTemplate(
              getActiveEmailsToNotify(mentionedUser),
              MAILCHIMP_TEMPLATES.ACTION_MENTION,
              translation('Email:actionMention', { name: user.name }),
              mapActionMentionContent(user, file, action, comment?.content)
            )
        ])()
      )
    )
  );
