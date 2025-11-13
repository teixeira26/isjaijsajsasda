import '../../../mocks/index.js';
import '../../../mocks/axios.js';

import { authRequest, generateToken } from '../../../helpers/request.js';
import { createLegalCase } from '../../../factories/legalCases.js';
import User from '../../../../src/models/users.js';
import legalCaseObj from '../../../mocks/legalCases.js';
import workspaceObj from '../../../mocks/workspace.js';
import {
  PJN_PARTICIPANT_CREATIONS_FUNCTION,
  PJN_PARTICIPANT_CREATION_FUNCTION,
  PJN_PARTICIPANT_DEFAULT_VALUE,
  PJN_PARTICIPANT_FILTER_KEY,
  PJN_PARTICIPANT_OTHER_VALUE,
  PJN_PARTICIPANT_TYPE,
  PJN_PARTICIPANT_UPDATING_FIELDS
} from '../../../helpers/participants.js';
import { createOtherUser } from '../../../factories/users.js';
import { prepareTests } from '../../../helpers/tests.js';
import { PJN_FILE_ARRAY_FIELD_MODEL } from '../../../../src/constants/pjn/pjn.js';
import { LIST_FIELD_EDITABLE_FIELDS } from '../../../../src/validations/pjn.js';
import { associateOtherUserToWorkspace, createWorkspace } from '../../../factories/workspaces.js';

let token = '';

const { workspace: defaultWorkspace } = workspaceObj;
const { pjnCase } = legalCaseObj;

const generateNewToken = async () => {
  token = await generateToken();
  const workspace = await createWorkspace({
    ...defaultWorkspace,
    _id: '5f9d6b6b1a6d5f0017d4c0d1'
  });
  await User.findOneAndUpdate({}, { $set: { workspace: workspace.id } });
};

const createGetParticipantsTest = participantType =>
  describe(`get pjn ${participantType}`, () => {
    const pjnCreationsFunction = PJN_PARTICIPANT_CREATIONS_FUNCTION[participantType];
    test(`It should get the ${participantType} correctly`, async () => {
      const user = await User.findOne();
      const legalCase = await createLegalCase(pjnCase, user);
      await pjnCreationsFunction(5, PJN_PARTICIPANT_DEFAULT_VALUE[participantType], legalCase);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=${participantType}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(5);
    });
    test(`It should get the ${participantType} filtered`, async () => {
      const user = await User.findOne();
      const legalCase = await createLegalCase(pjnCase, user);
      await pjnCreationsFunction(5, PJN_PARTICIPANT_DEFAULT_VALUE[participantType], legalCase);
      await pjnCreationsFunction(2, PJN_PARTICIPANT_OTHER_VALUE[participantType], legalCase);
      const participantFilterKey = PJN_PARTICIPANT_FILTER_KEY[participantType];
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=${participantType}&pjn${participantType}[filter][${participantFilterKey}]=${PJN_PARTICIPANT_OTHER_VALUE[participantType][participantFilterKey]}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(2);
    });
    test(`It should get an empty array if there are no ${participantType}`, async () => {
      const user = await User.findOne();
      const legalCase = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=${participantType}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(0);
    });
    test('It should fail if lawyer is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const legalCase = await createLegalCase(pjnCase, otherUser);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=${participantType}`
      );
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
  });

const createUpdateParticipantsTest = participantType =>
  describe(`update pjn ${participantType}`, () => {
    const pjnCreationFunction = PJN_PARTICIPANT_CREATION_FUNCTION[participantType];
    test(`It should update the ${participantType} correctly`, async () => {
      const user = await User.findOne();
      const legalCase = await createLegalCase(pjnCase, user);
      const { id } = await pjnCreationFunction(PJN_PARTICIPANT_DEFAULT_VALUE[participantType], legalCase);
      const response = await authRequest(token, 'put', `/legalCases/${legalCase.id}/listField/${id}`, {
        listFieldType: participantType,
        ...PJN_PARTICIPANT_UPDATING_FIELDS[participantType]
      });
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe(`${participantType} updated successfully`);
      const savedParticipant = await PJN_FILE_ARRAY_FIELD_MODEL[participantType].findById(id);
      expect(savedParticipant.emails?.[0]?.email).toEqual(
        PJN_PARTICIPANT_UPDATING_FIELDS[participantType]?.emails
      );
      expect(savedParticipant.contacts?.[0]?.contact).toEqual(
        PJN_PARTICIPANT_UPDATING_FIELDS[participantType]?.contacts
      );
    });
    test('It should fail if lawyer is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const legalCase = await createLegalCase(pjnCase, otherUser);
      const { id } = await pjnCreationFunction(PJN_PARTICIPANT_DEFAULT_VALUE[participantType], legalCase);
      const response = await authRequest(token, 'put', `/legalCases/${legalCase.id}/listField/${id}`, {
        listFieldType: participantType,
        ...PJN_PARTICIPANT_UPDATING_FIELDS[participantType]
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
    test('It should fail because body has invalid keys', async () => {
      const user = await User.findOne();
      const legalCase = await createLegalCase(pjnCase, user);
      const { id } = await pjnCreationFunction(PJN_PARTICIPANT_DEFAULT_VALUE[participantType], legalCase);
      const response = await authRequest(token, 'put', `/legalCases/${legalCase.id}/listField/${id}`, {
        listFieldType: participantType,
        invalidField: ''
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1056');
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: only ${LIST_FIELD_EDITABLE_FIELDS[participantType]} can be updated`
      );
    });
    test(`it should fail if the ${participantType} does not exist`, async () => {
      const user = await User.findOne();
      const legalCase = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'put',
        `/legalCases/${legalCase.id}/listField/41224d776a326fb40f000001`,
        { listFieldType: participantType, ...PJN_PARTICIPANT_UPDATING_FIELDS[participantType] }
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1054');
      expect(response.body[0].message).toEqual(
        `The ${participantType} with id 41224d776a326fb40f000001 was not found`
      );
    });
  });

describe('participants controller', () => {
  prepareTests('ubuntuTestingParticipantsDB', generateNewToken, generateNewToken);
  createGetParticipantsTest(PJN_PARTICIPANT_TYPE.EXPERTS);
  createGetParticipantsTest(PJN_PARTICIPANT_TYPE.PARTICIPANTS);
  createGetParticipantsTest(PJN_PARTICIPANT_TYPE.PROSECUTORS);
  createUpdateParticipantsTest(PJN_PARTICIPANT_TYPE.EXPERTS);
  createUpdateParticipantsTest(PJN_PARTICIPANT_TYPE.PARTICIPANTS);
  createUpdateParticipantsTest(PJN_PARTICIPANT_TYPE.PROSECUTORS);
});
