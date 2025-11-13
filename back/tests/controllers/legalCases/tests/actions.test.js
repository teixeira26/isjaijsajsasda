import '../../../mocks/index.js';
import '../../../mocks/axios.js';
import '../../../mocks/mailchimp.js';

import { authRequest, generateToken } from '../../../helpers/request.js';
import { createLegalCase } from '../../../factories/legalCases.js';
import User from '../../../../src/models/users.js';
import actionObj from '../../../mocks/actions.js';
import { createManyActions, createPjnActionWithComments } from '../../../factories/actions.js';
import legalCaseObj from '../../../mocks/legalCases.js';
import { prepareTests } from '../../../helpers/tests.js';
import { PjnAction } from '../../../../src/models/pjn/pjnAction.js';
import { ACTION_INVALID_FIELDS_TO_UPDATE } from '../../../../src/validations/pjn.js';
import { createOtherUser } from '../../../factories/users.js';
import { associateOtherUserToWorkspace, associateUserToWorkspace } from '../../../factories/workspaces.js';

let token = '';
const { pjnAction, pjnActionWithComments, pjnActionWithOtherType } = actionObj;

const { pjnCase } = legalCaseObj;

const generateNewToken = async () => {
  token = await generateToken();
};

describe('actions controller', () => {
  prepareTests('ubuntuTestingActionsDB', generateNewToken, generateNewToken);
  describe('get pjn actions', () => {
    test('It should get the actions correctly', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      await createManyActions(5, pjnAction, legalCase);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=actions`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(1);
    });
    test('It should get the actions comments correctly', async () => {
      const user = await User.findOne();
      const workspace = await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      await createPjnActionWithComments(pjnActionWithComments, legalCase, user, workspace);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=actions`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body[0].comments.length).toBe(pjnActionWithComments.comments.length);
    });
    test('It should get the actions with the correct type', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      await createManyActions(5, pjnAction, legalCase);
      await createManyActions(2, pjnActionWithOtherType, legalCase);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=actions&pjnactions[filter][type]=${pjnActionWithOtherType.type}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(1);
    });
  });
  describe('update pjn action', () => {
    test('It should update action correctly', async () => {
      const user = await User.findOne();
      const workspace = await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      const action = await createPjnActionWithComments(pjnActionWithComments, legalCase, user, workspace);
      const response = await authRequest(token, 'put', `/actions/${action.id}`, pjnActionWithOtherType);
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toEqual('PJN action updated successfully');
      const savedAction = await PjnAction.findById(action.id);
      expect(savedAction.type).toEqual(pjnActionWithOtherType.type);
    });
    test('it should fail if the action does not exist', async () => {
      const response = await authRequest(token, 'put', '/actions/41224d776a326fb40f000001', {
        type: 'aType'
      });
      expect(response.body[0].message).toEqual(
        'The pjnAction with id 41224d776a326fb40f000001 was not found'
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1050');
    });
    test('It should fail because body has invalid keys: pjnFile', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      const action = await createPjnActionWithComments(pjnActionWithComments, legalCase, user);
      const response = await authRequest(token, 'put', `/actions/${action.id}`, {
        pjnFile: legalCase.id
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1046');
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: ${ACTION_INVALID_FIELDS_TO_UPDATE} cannot be updated`
      );
    });
    test('It should fail because body has invalid keys: id', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      const action = await createPjnActionWithComments(pjnActionWithComments, legalCase, user);
      const response = await authRequest(token, 'put', `/actions/${action.id}`, {
        id: '41224d776a326fb40f000001'
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1046');
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: ${ACTION_INVALID_FIELDS_TO_UPDATE} cannot be updated`
      );
    });
    test('It should fail because user is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const legalCase = await createLegalCase(pjnCase, otherUser);
      const action = await createPjnActionWithComments(pjnActionWithComments, legalCase, otherUser);
      const response = await authRequest(token, 'put', `/actions/${action.id}`, {
        type: 'aType'
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
  });
});
