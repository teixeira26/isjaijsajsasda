/* eslint-disable id-length */
import { invalidKeys } from '../errors.js';

import { PJN_FILE_ARRAY_FIELD_MODEL, PJN_FILE_ARRAY_FIELD_NAME } from '#constants/pjn/pjn.js';
import { PJN_EVIDENCE_SCHEMA_PER_TYPE } from '#constants/pjn/evidences.js';
import { includes } from '#helpers/array.js';
import { getModelFields } from '#helpers/mongo.js';
import LegalCase from '#models/cases.js';
import { PjnAction } from '#models/pjn/pjnAction.js';
import { PjnEvidence } from '#models/pjn/pjnEvidence/pjnEvidence.js';
import { idsAreEqual } from '#utils/mongoose.js';
import {
  getEntityEditableFieldsValidation,
  getEntityExistenceValidation,
  getEntityImmutableFieldsValidation,
  getEntityValidFieldsValidation
} from '#validations/entities.js';
import Assignment from '#models/assignment.js';
import { isOwnerOrAdminUser } from '#models/users.js';
import { composePromises } from '#utils/promises.js';
import Workspace, { filterCredentials } from '#models/workspaces.js';
import { isEmpty } from '#utils/array/index.js';

const hasRelatedCredentialsToFile = (user, fileId) =>
  LegalCase.findById(fileId).then(file =>
    user.credentials.some(credential =>
      file.credentials.some(fileCredential => idsAreEqual(fileCredential.id, credential))
    )
  );

const isPublicSearchCase = (fileId) =>
  LegalCase.findById(fileId).then(file =>
    file?.caseType?.typeFields?.isPublicSearch === true
  );

const isAssignedOrIsRelated = (user, fileId) => {
  if (isOwnerOrAdminUser(user)) {
    return Promise.resolve(true);
  }
  
  return Promise.all([
    Assignment.exists({ legalCase: fileId, workspace: user.workspace, assignees: user.id }),
    hasRelatedCredentialsToFile(user, fileId),
    isPublicSearchCase(fileId)
  ]).then(([isAssigned, hasCredentials, isPublic]) => 
    isAssigned || hasCredentials || isPublic
  );
};

const fileBelongsToWorkspace = (workspaceId, fileId) =>
  composePromises([
    () => Workspace.findById(workspaceId),
    workspace => LegalCase.findById(fileId).then(legalCase => [workspace, legalCase]),
    ([workspace, legalCase]) => {
      const hasCredentials = !isEmpty(filterCredentials(workspace, legalCase.credentials));
      const isPublicSearch = legalCase?.caseType?.typeFields?.isPublicSearch === true;
      return Promise.resolve(hasCredentials || isPublicSearch);
    }
  ]);

export const getFileOwnerValidation = (fileId, user) => ({
  check: () =>
    composePromises([
      () => Promise.all([
        fileBelongsToWorkspace(user.workspace, fileId),
        isPublicSearchCase(fileId),
        isAssignedOrIsRelated(user, fileId)
      ]),
      ([belongsToWorkspace, isPublic, hasAccess]) => 
        belongsToWorkspace && (isPublic || hasAccess)
    ])(),
  err: () => invalidKeys('User does not have access to this case', '1048')
});

export const getCreateEvidenceValidations = (fileId, user, body) => [
  getFileOwnerValidation(fileId, user),
  {
    check: () => Promise.resolve(includes(Object.keys(body), getModelFields(PjnEvidence))),
    err: () => invalidKeys('There are invalid fields in body', '1050')
  },
  {
    check: () =>
      Promise.resolve(
        !body?.evidenceType?.typeFields ||
          !body?.evidenceType?.type ||
          includes(
            Object.keys(body.evidenceType.typeFields),
            Object.keys(PJN_EVIDENCE_SCHEMA_PER_TYPE[body.evidenceType.type]?.paths)
          )
      ),
    err: () => invalidKeys('There are invalid fields in body', '1051')
  }
];

export const getListFieldValidations = (fileId, user, listFieldType) => [
  {
    check: () => Promise.resolve(Object.values(PJN_FILE_ARRAY_FIELD_NAME).includes(listFieldType)),
    err: () => invalidKeys(`${listFieldType} is not a valid list field type`, '1049')
  },
  getFileOwnerValidation(fileId, user)
];

export const LIST_FIELD_EDITABLE_FIELDS = {
  [PJN_FILE_ARRAY_FIELD_NAME.ACTIONS]: ['comments'],
  [PJN_FILE_ARRAY_FIELD_NAME.PARTICIPANTS]: ['emails', 'contacts'],
  [PJN_FILE_ARRAY_FIELD_NAME.EXPERTS]: ['emails', 'contacts'],
  [PJN_FILE_ARRAY_FIELD_NAME.PROSECUTORS]: [],
  [PJN_FILE_ARRAY_FIELD_NAME.NOTES]: []
};

export const getListFieldUpdatingValidations = (body, listFieldType, id) => [
  getEntityExistenceValidation(listFieldType, '1054')(id),
  getEntityEditableFieldsValidation(body, LIST_FIELD_EDITABLE_FIELDS[listFieldType]),
  getEntityValidFieldsValidation(body, PJN_FILE_ARRAY_FIELD_MODEL[listFieldType])
];

export const getDeleteEvidenceValidations = (fileId, user, id) => [
  getFileOwnerValidation(fileId, user),
  getEntityExistenceValidation('PjnEvidence', '1055')(id)
];

export const ACTION_INVALID_FIELDS_TO_UPDATE = ['_id', 'id', 'pjnFile'];

export const getLegalActionUpdateValidations = (id, body, pjnAction, user) => [
  getEntityExistenceValidation('pjnAction', '1050')(id),
  getEntityImmutableFieldsValidation(body, ACTION_INVALID_FIELDS_TO_UPDATE),
  getEntityValidFieldsValidation(body, PjnAction),
  getFileOwnerValidation(pjnAction?.pjnFile, user)
];
