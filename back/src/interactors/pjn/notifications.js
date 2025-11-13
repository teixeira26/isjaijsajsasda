/* eslint-disable id-length */
import { requestWithLogin } from './pjn.js';
import { sendNewActionsEmail } from './actions.js';

import {
  getNotificationPageRequest,
  getNotificationsWithFiltersRequest
} from '#scrapers/pjn/notifications.js';
import { asyncFilter, composePromises, parallelTasksWithLimit } from '#utils/promises.js';
import {
  PjnNotification,
  notificationAggregationWithLawyer
} from '#models/pjn/notifications/notification.js';
import { getBucketUrl } from '#services/s3.js';
import { currentDate, getYesterdayStartOfDay } from '#utils/date/index.js';
import { uploadPDFToS3 } from '#controllers/files.js';
import { PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL } from '#constants/pjn/files.js';
import { changeFieldAndSave } from '#utils/entity.js';
import {
  ACTIONS_NOTIFICATIONS_STATES,
  ACTIONS_REAL_NOTIFICATIONS_STATES,
  CARDS_NOTIFICATIONS_ID,
  NOTIFICATION_PDF_URL
} from '#constants/pjn/notifications.js';
import { mapToPjnNotification, mapToPjnNotificationWithCredential } from '#mappers/pjn/notifications.js';
import { findOneEntityAndInsertIfNotExists, findOneEntityAndUpdate } from '#utils/mongoose.js';
import { convertToDotNotation, valueIfNotUndefined } from '#utils/object/index.js';
import { sendCardsNotificationsEmail } from '#mailers/notifications.js';
import LegalCase from '#models/cases.js';
import { isEmpty } from '#utils/array/index.js';
import { logErrorAndReject } from '#helpers/errors.js';
import User from '#models/users.js';
import SendNotificationsError from '#errors/sendNotificationsError.js';

const getNotificationsConfigurations = (pjnFileId, lawyer) => {
  const particularNotificationConfig = lawyer?.particularNotifications?.id(pjnFileId);
  const generalNotificationConfig = lawyer?.role?.roleFields?.notificationsConfiguration;
  const isFavorite = lawyer?.role?.roleFields?.favoriteCases?.includes(pjnFileId);
  return { particularNotificationConfig, generalNotificationConfig, isFavorite };
};

const cardsNotificationsisActive = (cardsNotifications, isFavorite) =>
  !!cardsNotifications &&
  (cardsNotifications === CARDS_NOTIFICATIONS_ID.NOTIFY_ALL_CARDS ||
    (isFavorite && cardsNotifications === CARDS_NOTIFICATIONS_ID.NOTIFY_ONLY_FAVOURITES));

export const hasToNotifyCard = lawyer => card =>
  LegalCase.findOne({
    'caseType.typeFields.number': card.pjnFile.number,
    'caseType.typeFields.jurisdiction': card.pjnFile.jurisdiction
  }).then(pjnFile => {
    const { particularNotificationConfig, generalNotificationConfig, isFavorite } =
      getNotificationsConfigurations(pjnFile.id, lawyer);
    return particularNotificationConfig
      ? particularNotificationConfig?.cardNotificationIsActive
      : cardsNotificationsisActive(generalNotificationConfig?.cardsNotifications, isFavorite);
  });

export const hasToNotifyLeaveNote = lawyer => pjnFile => {
  const { particularNotificationConfig, generalNotificationConfig } = getNotificationsConfigurations(
    pjnFile.id,
    lawyer
  );

  return (
    pjnFile.assignees.includes(lawyer.id.toString()) &&
    (particularNotificationConfig
      ? particularNotificationConfig?.leaveNoteNotificationIsActive
      : generalNotificationConfig?.leaveNoteNotificationIsActive)
  );
};

export const notesThatNeedToBeNotified = (lawyer, files) => files.filter(hasToNotifyLeaveNote(lawyer));

const createNotificationPdfFileName = notification => `${notification.pjnId}-${currentDate().getTime()}.pdf`;
const getPjnPdfUrl = notification => `${NOTIFICATION_PDF_URL}?idCedula=${notification.pjnId}`;

// eslint-disable-next-line id-length
const uploadNotificationPdfToS3AndSave = (notification, client) => {
  const pjnPdf = getPjnPdfUrl(notification);
  const fileName = createNotificationPdfFileName(notification);
  const s3PdfUrl = `${getBucketUrl()}/${fileName}`;
  return uploadPDFToS3({ fileUrl: pjnPdf, fileName, client }).then(() =>
    changeFieldAndSave(notification, 'pdfUrl', s3PdfUrl)
  );
};

const getPjnNotification = notification => () => mapToPjnNotification(notification);

const getMappedNotifications = credentialId => aResponse => {
  if (!aResponse?.data?.data || !Array.isArray(aResponse.data.data)) {
    console.warn('getMappedNotifications: Invalid response data', aResponse?.data);
    return [];
  }
  return aResponse.data.data.map(mapToPjnNotificationWithCredential(credentialId));
};

const getPjnNotifications = aResponse => {
  if (!aResponse?.data?.data || !Array.isArray(aResponse.data.data)) {
    console.warn('getPjnNotifications: Invalid response data', aResponse?.data);
    return Promise.resolve([]);
  }
  return parallelTasksWithLimit(
    aResponse.data.data.map(getPjnNotification),
    PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL
  );
};

const upsertPJNNotification = notification =>
  findOneEntityAndUpdate(
    PjnNotification,
    {
      pjnId: notification.pjnId
    },
    convertToDotNotation(notification)
  );

export const associateCredentialToPJNNotification = (notification, credentialId) =>
  PjnNotification.findByIdAndUpdate(notification.id, {
    $addToSet: {
      credentials: credentialId
    }
  });

const savePjnNotifications = (client, credentialId) => pjnNotifications =>
  composePromises([
    () =>
      parallelTasksWithLimit(
        pjnNotifications.map(notification => () => upsertPJNNotification(notification)),
        PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL
      ),
    notificationsInDB =>
      PjnNotification.updateMany(
        { _id: { $in: notificationsInDB?.map?.(notification => notification?.id) } },
        { $addToSet: { credentials: credentialId } }
      ).then(() => notificationsInDB),
    notificationsInDB =>
      parallelTasksWithLimit(
        notificationsInDB.map(
          notification => () =>
            Promise.resolve(!notification?.pdfUrl && uploadNotificationPdfToS3AndSave(notification, client))
        ),
        PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL,
        `uploadNotificationPdfToS3AndSave for credential: ${credentialId}, notifications: ${notificationsInDB?.length}`
      )
  ])();

const updatePjnNotification = client => notification => {
  const dottedBody = convertToDotNotation(notification);
  return findOneEntityAndInsertIfNotExists(
    PjnNotification,
    { pjnId: notification.pjnId },
    { ...dottedBody, wasNotified: false }
  ).then(savedNotification => uploadNotificationPdfToS3AndSave(savedNotification, client));
};

const updatePjnNotifications = client => notifications =>
  Promise.all(notifications.map(updatePjnNotification(client)));

export const importNotifications = (user, credentialId) => () =>
  requestWithLogin(({ client }) =>
    composePromises([
      getNotificationPageRequest({ client }),
      getNotificationsWithFiltersRequest({ client }),
      getPjnNotifications,
      savePjnNotifications(client, credentialId)
    ])()
  )(user, credentialId)();

const getDateFromToFilter = () => getYesterdayStartOfDay().toISOString().replace('Z', '');

const actionsThatNeedToBeNotified = lawyer => notifications =>
  asyncFilter(notifications, hasToNotifyCard(lawyer));

const sendNewNotificationsEmail = user => () =>
  composePromises([
    () => PjnNotification.aggregate(notificationAggregationWithLawyer(user)),
    actionsThatNeedToBeNotified(user),
    filteredNotifications =>
      !isEmpty(filteredNotifications) && sendCardsNotificationsEmail(user, filteredNotifications)
  ])();

export const sendNotifications = user =>
  composePromises([sendNewActionsEmail(user), sendNewNotificationsEmail(user)])().catch(error =>
    Promise.reject(new SendNotificationsError({ message: error }))
  );

export const updateNotifications = (client, credentialId) =>
  composePromises([
    getNotificationPageRequest({ client }),
    getNotificationsWithFiltersRequest({
      client,
      filters: { dateFrom: getDateFromToFilter() }
    }),
    getMappedNotifications(credentialId),
    updatePjnNotifications(client)
  ])().catch(error => logErrorAndReject(error, Error));

const getRealNotificationStatesToNotify = statesToNotify =>
  statesToNotify.map(state => ACTIONS_REAL_NOTIFICATIONS_STATES[state]).flat();

const isIncludedInStatesToNotify = (statesToNotify, state) =>
  statesToNotify.includes(ACTIONS_NOTIFICATIONS_STATES.OTHERS) ||
  getRealNotificationStatesToNotify(statesToNotify).includes(state);

const hasSomethingToNotifyByGeneralActionsConfig = (actionsNotifications, action) =>
  actionsNotifications?.isActive &&
  isIncludedInStatesToNotify(actionsNotifications?.statesToNotify, action?.type);

const hasSomethingToNotifyByGeneralConfig = (generalNotificationConfig, action, isFavorite) =>
  hasSomethingToNotifyByGeneralActionsConfig(
    generalNotificationConfig?.actionsNotifications?.allFiles,
    action
  ) ||
  (isFavorite &&
    hasSomethingToNotifyByGeneralActionsConfig(
      generalNotificationConfig?.actionsNotifications?.favouriteFiles,
      action
    ));

const hasSomethingToNotifyByParticularConfig = (particularNotificationConfig, action) =>
  isIncludedInStatesToNotify(particularNotificationConfig?.actionNotificationsStatesToNotify, action?.type);

export const hasToNotifyAction = lawyer => action => {
  const { particularNotificationConfig, generalNotificationConfig, isFavorite } =
    getNotificationsConfigurations(action.pjnFile, lawyer);
  return particularNotificationConfig
    ? hasSomethingToNotifyByParticularConfig(particularNotificationConfig, action)
    : hasSomethingToNotifyByGeneralConfig(generalNotificationConfig, action, isFavorite);
};

export const removeParticularNotificationConfig = (user, legalCase) =>
  User.findByIdAndUpdate(user.id, {
    $pull: { particularNotifications: { _id: legalCase.id } }
  });

export const updateParticularConfiguration = (user, legalCaseId, config) => {
  const existingConfig = user?.particularNotifications?.id(legalCaseId);
  if (existingConfig) {
    return User.findOneAndUpdate(
      { _id: user.id, 'particularNotifications._id': legalCaseId },
      {
        $set: {
          'particularNotifications.$.cardNotificationIsActive': valueIfNotUndefined(
            config.cardNotificationIsActive,
            existingConfig.cardNotificationIsActive
          ),
          'particularNotifications.$.actionNotificationsStatesToNotify': valueIfNotUndefined(
            config.actionNotificationsStatesToNotify,
            existingConfig.actionNotificationsStatesToNotify
          ),
          'particularNotifications.$.leaveNoteNotificationIsActive': valueIfNotUndefined(
            config.leaveNoteNotificationIsActive,
            existingConfig.leaveNoteNotificationIsActive
          )
        }
      }
    );
  }

  return User.findByIdAndUpdate(user.id, {
    $addToSet: { particularNotifications: { _id: legalCaseId, ...config } }
  });
};
