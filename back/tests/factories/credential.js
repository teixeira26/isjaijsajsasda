import userObj from '../mocks/user.js';
import credentialsObj from '../mocks/credentials.js';
import Credential from '../../src/models/systemCredential.js';

import { createUser } from './users.js';
import { createMany } from './helpers.js';

const { user: defaultLawyer } = userObj;
const { defaultCredential } = credentialsObj;

export const createCredential = async (credential = defaultCredential, aLawyer) => {
  const lawyer = aLawyer || (await createUser(defaultLawyer));

  return new Credential({ ...credential, lawyers: [lawyer.id] }).save();
};

export const createManyCredentials = async (numberOfCredentials, aLawyer, credential = defaultCredential) => {
  const lawyer = aLawyer || (await createUser(defaultLawyer));
  return createMany(Credential, { ...credential, lawyers: [lawyer.id] })(numberOfCredentials);
};
