import { entityAlreadyExists, entityNotFound, invalidKeys } from '../errors.js';

import { getEntityExistenceValidation } from './entities.js';

import User, { isOwnerUser } from '#models/users.js';
import { includes } from '#helpers/array.js';
import { getModelFields } from '#helpers/mongo.js';
import { ROLES } from '#constants/users.js';
import { idsAreEqual } from '#utils/mongoose.js';

export const USER_NOT_EXIST_VALIDATIONS = [
  {
    check: user => User.findOne({ email: user.email }).then(existentUser => !existentUser),
    err: user => entityAlreadyExists(`email ${user.email}`, 'user', '1031')
  }
];

export const getUserExistenceValidation = getEntityExistenceValidation('user', '1040');

export const getUserExistenceValidations = id => [getEntityExistenceValidation('user', '1040')(id)];

export const getUserEditionValidations = ({
  id,
  email,
  body,
  modifierRole,
  modifierWorkspace,
  modifierId
}) => [
  {
    check: user => Promise.resolve(!!user),
    err: () => entityNotFound(`id ${id}`, 'user', '1035')
  },
  {
    check: () => Promise.resolve(!email),
    err: () => invalidKeys('There are invalid fields in body: email cannot be updated', '1035')
  },
  {
    check: () => Promise.resolve(includes(Object.keys(body), getModelFields(User))),
    err: () => invalidKeys('There are invalid fields in body', '1035')
  },
  {
    check: user => Promise.resolve(modifierRole === ROLES.OWNER || user?.role?.type !== ROLES.OWNER),
    err: () => invalidKeys('Only the owner can update the owner role', '1035')
  },
  {
    check: user => Promise.resolve(idsAreEqual(user?.workspace, modifierWorkspace)),
    err: () => invalidKeys('Only users of the same workspace can be updated', '1035')
  },
  {
    check: () => Promise.resolve(!idsAreEqual(id, modifierId) || !body?.role?.type),
    err: () => invalidKeys('User cannot update its own role', '1035')
  },
  {
    check: () => Promise.resolve(!isOwnerUser(body)),
    err: () => invalidKeys('Owner role cannot be asigned, it must be transfered', '1035')
  }
];
