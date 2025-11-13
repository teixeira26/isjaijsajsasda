import '../../../mocks/index.js';
import '../../../mocks/axios.js';

import { authRequest, generateToken } from '../../../helpers/request.js';
import { LEGAL_SYSTEMS_TYPES } from '../../../../src/constants/legalSystems.js';
import { prepareTests } from '../../../helpers/tests.js';
import credentialsObj from '../../../mocks/credentials.js';
import { createCredential, createManyCredentials } from '../../../factories/credential.js';
import User from '../../../../src/models/users.js';
import Credential from '../../../../src/models/systemCredential.js';
import { createUser } from '../../../factories/users.js';
import { createManyLegalCases } from '../../../factories/legalCases.js';
import legalCaseObj from '../../../mocks/legalCases.js';
import { createManyNotifications } from '../../../factories/notifications.js';
import notificationObj from '../../../mocks/notifications.js';
import LegalCase from '../../../../src/models/cases.js';
import { PjnNotification } from '../../../../src/models/pjn/notifications/notification.js';
import workspaceObj from '../../../mocks/workspace.js';
import { createWorkspace } from '../../../factories/workspaces.js';
import Workspace from '../../../../src/models/workspaces.js';

let token = '';

const { pjnNotification } = notificationObj;
const { pjnCase } = legalCaseObj;
const { defaultCredential } = credentialsObj;
const {
  credentialType: {
    typeFields: { username, password }
  }
} = defaultCredential;
const { workspace: defaultWorkspace } = workspaceObj;

const systemType = LEGAL_SYSTEMS_TYPES.PJN;
const generateNewToken = async () => {
  token = await generateToken();
};

describe('lawyers controller', () => {
  prepareTests('ubuntuTestingLawyersDB', generateNewToken, generateNewToken);
  describe('update system credentials', () => {
    test('It should update the lawyer credentials correctly', async () => {
      const body = { systemType, username, password };
      const response = await authRequest(token, 'post', '/credentials', body);
      expect(response.statusCode).toBe(201);
    });
    test('It should fail if the system type is not a string', async () => {
      const body = { systemType: true, username, password };
      const response = await authRequest(token, 'post', '/credentials', body);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0041');
      expect(response.body[0].message).toBe('systemType must be present and should be a string');
    });
    test('It should fail if the system type is not present', async () => {
      const body = { username, password };
      const response = await authRequest(token, 'post', '/credentials', body);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0041');
      expect(response.body[0].message).toBe('systemType must be present and should be a string');
    });
    test('It should fail if the username is not a string', async () => {
      const body = { username: true, systemType, password };
      const response = await authRequest(token, 'post', '/credentials', body);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0039');
      expect(response.body[0].message).toBe('username must be present and should be a string');
    });
    test('It should fail if the username is not present', async () => {
      const body = { systemType, password };
      const response = await authRequest(token, 'post', '/credentials', body);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0039');
      expect(response.body[0].message).toBe('username must be present and should be a string');
    });
    test('It should fail if the password is not a string', async () => {
      const body = { username, systemType, password: true };
      const response = await authRequest(token, 'post', '/credentials', body);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0040');
      expect(response.body[0].message).toBe('password must be present and should be a string');
    });
    test('It should fail if the system type is not present', async () => {
      const body = { username, systemType };
      const response = await authRequest(token, 'post', '/credentials', body);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('0040');
      expect(response.body[0].message).toBe('password must be present and should be a string');
    });
  });
  describe('get credentials', () => {
    test('It should get the credentials correctly', async () => {
      const user = await User.findOne();
      await createManyCredentials(5, user);
      const response = await authRequest(token, 'get', '/credentials');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(5);
    });
    test('It should get an empty array if there are no credentials', async () => {
      const response = await authRequest(token, 'get', '/credentials');
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(0);
    });
  });
  describe('delete credential', () => {
    test('It should delete the credential correctly', async () => {
      const user = await User.findOne();
      const credential = await createCredential(defaultCredential, user);
      const response = await authRequest(token, 'delete', `/credentials/${credential.id}`);

      const savedCredential = await Credential.findById(credential.id);
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Credential deleted successfully');
      expect(savedCredential).toBeNull();
    });
    test('It should not delete legalcases related to other credentials', async () => {
      const user = await User.findOne();
      const credential = await createCredential(defaultCredential, user);
      const secondCredential = await createCredential(defaultCredential, user);
      await createManyLegalCases(5, user, { ...pjnCase, credential: credential.id });
      await LegalCase.updateMany({}, { $push: { credentials: { id: secondCredential.id } } });
      await createManyNotifications(5, user, {
        ...pjnNotification,
        credential: credential.id
      });
      const response = await authRequest(token, 'delete', `/credentials/${credential.id}`);
      const legalCases = await LegalCase.find();
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Credential deleted successfully');
      expect(legalCases.length).toBe(5);
    });
    test('It should delete related legalcases and notifications', async () => {
      const user = await User.findOne();
      const credential = await createCredential(defaultCredential, user);
      await createManyLegalCases(5, user, { ...pjnCase, credential: credential.id });
      await createManyNotifications(5, user, {
        ...pjnNotification,
        credential: credential.id
      });
      const response = await authRequest(token, 'delete', `/credentials/${credential.id}`);
      const legalCases = await LegalCase.find();
      const notifications = await PjnNotification.find({ credential: credential.id });
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Credential deleted successfully');
      expect(legalCases.length).toBe(0);
      expect(notifications.length).toBe(0);
    });
    describe('when credential is used by many users', () => {
      test('It should not delete anything but remove it from user', async () => {
        const user = await User.findOne();
        const otherUser = await createUser();
        const credential = await createCredential(defaultCredential, user);
        await Credential.findByIdAndUpdate(credential.id, { $push: { lawyers: otherUser.id } });
        await User.findByIdAndUpdate(user.id, { $push: { credentials: credential.id } });
        await User.findByIdAndUpdate(otherUser.id, { $push: { credentials: credential.id } });
        await createManyLegalCases(5, user, { ...pjnCase, credential: credential.id });
        await createManyNotifications(
          5,
          user,
          {
            ...pjnNotification,
            credential: credential.id
          },
          true
        );

        const response = await authRequest(token, 'delete', `/credentials/${credential.id}`);
        const legalCases = await LegalCase.find({ 'credentials.id': credential.id });
        const notifications = await PjnNotification.find({ credentials: credential.id });
        const savedCredential = await Credential.findById(credential.id);
        const savedUser = await User.findById(user.id);
        const savedOtherUser = await User.findById(otherUser.id);
        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Credential deleted successfully');
        expect(savedCredential).not.toBeNull();
        expect(savedUser.credentials.length).toBe(0);
        expect(savedOtherUser.credentials.length).toBe(1);
        expect(savedCredential.lawyers.length).toBe(1);
        expect(legalCases.length).toBe(5);
        expect(notifications.length).toBe(5);
      });
      test('If is only credential from workspace it should delete it from it', async () => {
        const user = await User.findOne();
        const otherUser = await createUser();
        const credential = await createCredential(defaultCredential, user);
        const workspace = await createWorkspace(defaultWorkspace, user);
        await Workspace.findByIdAndUpdate(workspace.id, { $push: { credentials: credential.id } });
        await Credential.findByIdAndUpdate(credential.id, { $push: { lawyers: otherUser.id } });
        await User.findByIdAndUpdate(user.id, {
          $push: { credentials: credential.id },
          $set: { workspace: workspace.id }
        });
        await User.findByIdAndUpdate(otherUser.id, {
          $push: { credentials: credential.id },
          $set: { workspace: '6478dc75034cd219ca1b5dd1' }
        });

        const response = await authRequest(token, 'delete', `/credentials/${credential.id}`);
        const savedCredential = await Credential.findById(credential.id);
        const savedUser = await User.findById(user.id);
        const savedWorkspace = await Workspace.findById(workspace.id);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Credential deleted successfully');
        expect(savedCredential).not.toBeNull();
        expect(savedUser.credentials.length).toBe(0);
        expect(savedCredential.lawyers.length).toBe(1);
        expect(savedWorkspace.credentials.length).toBe(0);
      });
    });
    test('It should fail if lawyer is not the owner of the credential', async () => {
      const otherUser = await createUser();
      const credential = await createCredential(defaultCredential, otherUser);
      const response = await authRequest(token, 'delete', `/credentials/${credential.id}`);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1046');
      expect(response.body[0].message).toEqual('This is not the owner of this credential');
    });
    test('It should fail because the credential does not exist', async () => {
      const response = await authRequest(token, 'delete', '/credentials/41224d776a326fb40f000002');
      expect(response.body[0].message).toEqual(
        'The Credential with id 41224d776a326fb40f000002 was not found'
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1137');
    });
  });
});
