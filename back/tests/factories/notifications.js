import { PjnNotification } from '../../src/models/pjn/notifications/notification.js';
import userObj from '../mocks/user.js';
import notificationObj from '../mocks/notifications.js';
import credentialObj from '../mocks/credentials.js';
import legalCaseObj from '../mocks/legalCases.js';
import User from '../../src/models/users.js';
import Workspace from '../../src/models/workspaces.js';

import { createUser } from './users.js';
import { createMany } from './helpers.js';
import { createCredential } from './credential.js';
import { createLegalCase } from './legalCases.js';

const { user: defaultLawyer } = userObj;
const { pjnNotification } = notificationObj;
const { defaultCredential } = credentialObj;
const { pjnCase } = legalCaseObj;

export const createNotification = async (
  { credential: credentialId, ...notification } = pjnNotification,
  aLawyer
) => {
  const lawyer = aLawyer || (await createUser(defaultLawyer));
  const credential = credentialId ? { id: credentialId } : await createCredential(defaultCredential, lawyer);
  await User.findByIdAndUpdate(lawyer.id, { $addToSet: { credentials: credential.id } });
  await Workspace.findByIdAndUpdate(lawyer.workspace, { $addToSet: { credentials: credential.id } });
  await createLegalCase({ ...pjnCase, credential: credentialId }, lawyer);

  return new PjnNotification({ ...notification, credentials: [credential.id] }).save();
};

export const createManyNotifications = async (
  numberOfNotifications,
  aLawyer,
  { credential: credentialId, ...legalCase } = pjnNotification,
  legalCaseCreated
) => {
  const lawyer = aLawyer || (await createUser(defaultLawyer));
  const credential = credentialId ? { id: credentialId } : await createCredential(defaultCredential, lawyer);
  await User.findByIdAndUpdate(lawyer.id, { $addToSet: { credentials: credential.id } });
  await Workspace.findByIdAndUpdate(lawyer.workspace, { $addToSet: { credentials: credential.id } });
  await (legalCaseCreated || createLegalCase({ ...pjnCase, credential: credentialId }, lawyer));

  return createMany(PjnNotification, { ...legalCase, credentials: [credential.id] })(numberOfNotifications);
};
