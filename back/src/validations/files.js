/* eslint-disable id-length */
import { getFileOwnerValidation } from './pjn.js';
import { notificationOwnerValidation } from './notifications.js';

import { ENTITIES_WITH_PDF } from '#constants/files.js';

const GET_PDF_OWNER_VALIDATIONS_BY_ENTITY = {
  [ENTITIES_WITH_PDF.ACTIONS]: (action, user) => [getFileOwnerValidation(action.pjnFile, user)],
  [ENTITIES_WITH_PDF.NOTIFICATIONS]: (notification, user) => [
    notificationOwnerValidation(user, notification)
  ],
  [ENTITIES_WITH_PDF.EVIDENCES]: (evidence, user) => [getFileOwnerValidation(evidence.pjnFile, user)],
  [ENTITIES_WITH_PDF.TASKS]: (task, user) => [getFileOwnerValidation(task.legalCase, user)]
};

export const getPdfOwnerValidations = (entityType, user, entity) =>
  GET_PDF_OWNER_VALIDATIONS_BY_ENTITY[entityType](entity, user);
