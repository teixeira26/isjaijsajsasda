/* eslint-disable id-length */
import { invalidKeys } from '../errors.js';

import { getFileOwnerValidation } from './pjn.js';

import { idsAreEqual } from '#utils/mongoose.js';
import { PjnNotification } from '#models/pjn/notifications/notification.js';
import {
  getEntityEditableFieldsValidation,
  getEntityExistenceValidation,
  getEntityValidFieldsValidation
} from '#validations/entities.js';
import { composePromises } from '#utils/promises.js';
import Workspace from '#models/workspaces.js';

export const NOTIFICATION_EDITABLE_FIELDS = ['pdfWasOpened'];

export const getNotificationExistenceValidation = getEntityExistenceValidation('notification', '1052');
export const getLegalCaseExistenceValidation = getEntityExistenceValidation('legalCase', '1062');

const hasRelatedCredentialsToNotification = (workspaceId, notification) =>
  composePromises([
    () => Workspace.findById(workspaceId),
    workspace =>
      workspace.credentials.some(workspaceCredential =>
        notification.credentials.some(notifCredential => idsAreEqual(workspaceCredential, notifCredential))
      )
  ])();

export const notificationOwnerValidation = (user, entity) => ({
  check: anEntity => hasRelatedCredentialsToNotification(user.workspace, anEntity || entity),
  err: () => invalidKeys('User does not have access to this case', '1053')
});

export const getNotificationsUpdateValidations = (id, body, user) => [
  getNotificationExistenceValidation(id),
  getEntityEditableFieldsValidation(body, NOTIFICATION_EDITABLE_FIELDS),
  getEntityValidFieldsValidation(body, PjnNotification),
  notificationOwnerValidation(user)
];

export const deleteAndUpdateParticularConfigValidations = (id, user) => [
  getLegalCaseExistenceValidation(id),
  getFileOwnerValidation(id, user)
];
