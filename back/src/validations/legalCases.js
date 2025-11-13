/* eslint-disable id-length */
import { fileNotImported, userCannotAssign } from '../errors.js';

import LegalCase from '#models/cases.js';
import { PjnEvidence } from '#models/pjn/pjnEvidence/pjnEvidence.js';
import {
  getEntityExistenceValidation,
  getEntityImmutableFieldsValidation,
  getEntityValidFieldsValidation
} from '#validations/entities.js';
import { getFileOwnerValidation } from '#validations/pjn.js';
import { getRelatedCredentials } from '#models/workspaces.js';
import { isAdminUser, isOwnerUser } from '#models/users.js';

export const CASE_INVALID_FIELDS_TO_UPDATE = ['_id', 'caseType.type', 'lawyer', 'id'];

export const EVIDENCE_IMMUTABLE_FIELDS = ['_id', 'id'];
export const getCaseExistenceValidations = getEntityExistenceValidation('legalCase', '1042');

export const getLegalCaseUpdateValidations = (id, body, legalCase, user) => [
  getCaseExistenceValidations(id),
  getEntityImmutableFieldsValidation(body, CASE_INVALID_FIELDS_TO_UPDATE),
  getEntityValidFieldsValidation(body, LegalCase),
  getFileOwnerValidation(legalCase?.id, user)
];

export const getEvidenceUpdateValidations = (id, body, legalCaseId, user) => [
  getEntityExistenceValidation('pjnevidence', '1060')(id),
  getEntityImmutableFieldsValidation(body, EVIDENCE_IMMUTABLE_FIELDS),
  getEntityValidFieldsValidation(body, PjnEvidence),
  getFileOwnerValidation(legalCaseId, user)
];

const getPermitsOverLegalCaseValidation = (legalCaseId, workspace, user) => ({
  check: legalCase =>
    Promise.resolve(
      !legalCase ||
        isOwnerUser(user) ||
        isAdminUser(user) ||
        getRelatedCredentials(workspace, legalCase.credentials)
          .map(({ id }) => id)
          .some(id => user.credentials.includes(id))
    ),
  err: () => userCannotAssign(legalCaseId, '1175')
});

const getIsImportedInWorkspaceValidation = (id, workspace) => ({
  check: legalCase => Promise.resolve(!legalCase || workspace.importedCases.includes(id)),
  err: () => fileNotImported(id, '1173')
});

export const getAssignOrLeaveNoteFileValidations = (id, workspace, user) => [
  getCaseExistenceValidations(id),
  getIsImportedInWorkspaceValidation(id, workspace),
  getPermitsOverLegalCaseValidation(id, workspace, user)
];
