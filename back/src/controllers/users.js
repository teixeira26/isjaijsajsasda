/* eslint-disable no-use-before-define */
import { entityNotFound } from '../errors.js';

import { logger } from '#logger';

import { encodeLogin as encode } from '#services/session.js';
import { catchRequest, endRequest } from '#helpers/request.js';
import signInMapper from '#serializers/users.js';
import { composePromises } from '#utils/promises.js';
import User, { hasNewRole } from '#models/users.js';
import { validateEntity } from '#validations/entities.js';
import {
  getUserEditionValidations,
  getUserExistenceValidation,
  USER_NOT_EXIST_VALIDATIONS
} from '#validations/users.js';
import mapUser, { mapNewUser } from '#mappers/users.js';
import { buildQuery } from '#helpers/mongo.js';
import { findUserByIdAndUpdate, sendRoleAssignmentEmail, sendUserWelcomeEmail } from '#interactors/users.js';
import { currentDate } from '#utils/date/index.js';
import { ROLES } from '#constants/users.js';
import { idsAreEqual } from '#utils/mongoose.js';

export const signInFlow = async (user, res) => {
  await User.findByIdAndUpdate(user.id, { lastLogin: currentDate() });
  const payload = encode(user.email);
  res.set('authorization', payload);
  logger.info(`User ${user.email} signed in`);
  return endRequest({
    response: signInMapper({
      token: payload,
      email: user.email,
      role: user.role?.type
    }),
    code: 200,
    res
  });
};

export const saveUser = ({ body }, res) =>
  composePromises([
    () => Promise.resolve(new User(mapNewUser(body))),
    user => validateEntity(user, USER_NOT_EXIST_VALIDATIONS),
    validatedUser => validatedUser.save(),
    savedUser => signIn({ body: { ...savedUser.toObject(), isSignUp: true } }, res)
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error saving User',
      internalCode: '1031'
    })
  );

export const signIn = (req, res) =>
  composePromises([
    () => User.findOne({ email: req.body.email }),
    user => (user ? signInFlow(user, res) : saveUser(req, res))
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error singning in',
      internalCode: '1033'
    })
  );

export const getUser = ({ user }, res) =>
  Promise.resolve(endRequest({ response: mapUser(user), code: 200, res })).catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting User',
      internalCode: '1030'
    })
  );

export const getUserById = ({ params: { id } }, res) =>
  composePromises([
    () => User.findById(id),
    user => validateEntity(user, [getUserExistenceValidation(id)]),
    validatedUser =>
      endRequest({
        response: {
          user: mapUser(validatedUser)
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting User',
      internalCode: '1041'
    })
  );

export const getUsers = ({ query }, res) =>
  composePromises([
    () =>
      buildQuery({
        Model: User,
        query,
        initialFilter: {},
        initialSort: { updatedAt: -1 },
        initialLimit: 100
      }),
    users => endRequest({ response: users.map(mapUser), code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting users',
      internalCode: '1037'
    })
  );

export const updateUser = ({ user, body }, res) =>
  updateUserById(
    {
      params: { id: user.id },
      body,
      user: { id: user.id, role: { type: ROLES.OWNER }, workspace: user.workspace }
    },
    res
  );

export const updateUserById = (
  {
    params: { id },
    body,
    user: {
      name,
      surname,
      id: modifierId,
      role: { type: modifierRole },
      workspace
    }
  },
  res
) =>
  composePromises([
    () => User.findById(id),
    user =>
      validateEntity(
        user,
        getUserEditionValidations({
          id,
          email: body.email,
          body,
          modifierRole,
          modifierWorkspace: workspace,
          modifierId
        })
      ),
    validatedUser => Promise.all([findUserByIdAndUpdate(validatedUser, body, true), validatedUser]),
    ([updatedUser, validatedUser]) =>
      hasNewRole(updatedUser, validatedUser) && !idsAreEqual(id, modifierId)
        ? sendRoleAssignmentEmail(updatedUser, name, surname)
        : updatedUser,
    updatedUser =>
      endRequest({
        response: {
          email: updatedUser.email
        },
        code: 201,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error updating user',
      internalCode: '1035'
    })
  );

export const checkEmail = (req, res) => {
  const {
    query: { email }
  } = req;

  return User.findOne({ email })
    .then(user =>
      user
        ? endRequest({
            response: { authWithGoogle: user.authWithGoogle },
            code: 200,
            res
          })
        : catchRequest({ err: entityNotFound(`email ${email}`, 'user', '1044'), res })
    )
    .catch(err =>
      catchRequest({
        err,
        res,
        message: 'Error checking email',
        internalCode: '1045'
      })
    );
};

export const sendWelcomeEmail = ({ user: { email, name } }, res) =>
  sendUserWelcomeEmail({ email, name })
    .then(() =>
      endRequest({
        response: { message: 'Email sent' },
        code: 200,
        res
      })
    )
    .catch(err =>
      catchRequest({
        err,
        res,
        message: 'Error sending welcome email',
        internalCode: '1047'
      })
    );
