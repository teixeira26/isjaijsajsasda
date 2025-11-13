import { isString } from '@Zerf-dev/utils';

import { invalidKeys } from '../errors.js';

import { getFileOwnerValidation } from './pjn.js';

import { getEntityExistenceValidation, getEntityValidFieldsValidation } from '#validations/entities.js';
import Task from '#models/tasks.js';
import { isStringOrDate } from '#utils/date/index.js';

export const getTaskExistenceValidations = getEntityExistenceValidation('task', '1068');
const getCaseExistenceValidations = getEntityExistenceValidation('legalCase', '1069');
const validateFiles = files => ({
  check: () =>
    Promise.resolve(
      files.every(file => isString(file.url) && isString(file.type) && isStringOrDate(file.uploadDate))
    ),
  err: () => invalidKeys('There are invalid files in body', '1070')
});

// eslint-disable-next-line id-length
export const getCreateTaskValidations = (body, legalCaseId, user) => [
  getCaseExistenceValidations(legalCaseId),
  getEntityValidFieldsValidation(body, Task),
  getFileOwnerValidation(legalCaseId, user),
  {
    check: () => Promise.resolve(!!body.title),
    err: () => invalidKeys('Title is required in task', '1067')
  },
  validateFiles(body.files || [])
];

export const getUpdateTaskValidations = (body, legalCaseId, user) => [
  getEntityValidFieldsValidation(body, Task),
  getFileOwnerValidation(legalCaseId, user),
  validateFiles(body.files || [])
];

export const getDeleteTaskValidations = (legalCaseId, user) => [getFileOwnerValidation(legalCaseId, user)];
