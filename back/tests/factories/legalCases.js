import { arrayOfIndexes, addDays } from '@Zerf-dev/utils';

import userObj from '../mocks/user.js';
import casesObj from '../mocks/legalCases.js';
import credentialObj from '../mocks/credentials.js';
import LegalCase from '../../src/models/cases.js';
import User from '../../src/models/users.js';
import Workspace from '../../src/models/workspaces.js';

import { createUser } from './users.js';
import { createMany } from './helpers.js';
import { createCredential } from './credential.js';

const { user: defaultLawyer } = userObj;
const { defaultCredential } = credentialObj;
const { pjnCase } = casesObj;

export const createLegalCase = async ({ credential: credentialId, ...legalCase } = pjnCase, aLawyer) => {
  const lawyer = (await User.findOne({ email: aLawyer.email })) || (await createUser(defaultLawyer));
  const credential = credentialId ? { id: credentialId } : await createCredential(defaultCredential, lawyer);
  await User.findByIdAndUpdate(lawyer.id, { $addToSet: { credentials: credential.id } });
  await Workspace.findByIdAndUpdate(lawyer.workspace, { $addToSet: { credentials: credential.id } });

  // TODO: Change to use many credentials
  return new LegalCase({ ...legalCase, credentials: [{ id: credential.id }] }).save();
};

export const createManyLegalCases = async (
  numberOfCases,
  aLawyer,
  { credential: credentialId, ...legalCase } = pjnCase
) => {
  const lawyer = aLawyer || (await createUser(defaultLawyer));
  const credential = credentialId ? { id: credentialId } : await createCredential(defaultCredential, lawyer);
  await User.findByIdAndUpdate(lawyer.id, { $addToSet: { credentials: credential.id } });

  return createMany(LegalCase, {
    ...legalCase,
    credentials: [{ id: credential.id, isPublic: false, isMarkedAsFavorite: false }]
  })(numberOfCases);
};

export const createManySequentialLegalCases = async (numberOfCases, aLawyer, legalCase = pjnCase) => {
  const lawyer = aLawyer || (await createUser(defaultLawyer));
  const { type, typeFields } = legalCase.caseType;
  return Promise.all(
    arrayOfIndexes(numberOfCases).map(index =>
      createLegalCase(
        {
          ...legalCase,
          caseType: {
            type,
            typeFields: {
              ...typeFields,
              lastAction: addDays(legalCase.caseType.typeFields.lastAction, index)
            }
          }
        },
        lawyer
      )
    )
  );
};

// eslint-disable-next-line id-length
export const createLegalCaseWithInvolvedFiles = (legalFile, user, involvedFiles) => {
  const {
    caseType: { type, typeFields },
    ...otherFields
  } = legalFile;
  return createLegalCase(
    {
      caseType: { type, typeFields: { ...typeFields, involvedFiles } },
      ...otherFields
    },
    user
  );
};
