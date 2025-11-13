/* eslint-disable id-length */
import { invalidKeys } from '../errors.js';

import { idsAreEqual } from '#utils/mongoose.js';
import { getEntityExistenceValidation } from '#validations/entities.js';

const getCredentialExistenceValidation = getEntityExistenceValidation('Credential', '1137');

export const getCredentialOwnerValidation = user => ({
  check: credential => Promise.resolve(credential?.lawyers?.some(id => idsAreEqual(id, user.id))),
  err: () => invalidKeys('This is not the owner of this credential', '1046')
});

export const getDeleteCredentialValidations = (user, id) => [
  getCredentialExistenceValidation(id),
  getCredentialOwnerValidation(user)
];
