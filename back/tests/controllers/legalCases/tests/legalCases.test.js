/* eslint-disable max-lines */
import '../../../mocks/pusher.js';
import '../../../mocks/index.js';
import '../../../mocks/axios.js';

import { authRequest, generateToken } from '../../../helpers/request.js';
import {
  createLegalCase,
  createLegalCaseWithInvolvedFiles,
  createManyLegalCases,
  createManySequentialLegalCases
} from '../../../factories/legalCases.js';
import User from '../../../../src/models/users.js';
import LegalCase from '../../../../src/models/cases.js';
import legalCaseObj from '../../../mocks/legalCases.js';
import credentialObj from '../../../mocks/credentials.js';
import { CASE_INVALID_FIELDS_TO_UPDATE } from '../../../../src/validations/legalCases.js';
import { createOtherUser } from '../../../factories/users.js';
import { prepareTests } from '../../../helpers/tests.js';
import { createCredential } from '../../../factories/credential.js';
import {
  associateOtherUserToWorkspace,
  associateUserToWorkspace,
  createWorkspace
} from '../../../factories/workspaces.js';
import Workspace from '../../../../src/models/workspaces.js';
import { ROLES } from '../../../../src/constants/users.js';

let token = '';
const { pjnCase, pjnCaseWithOtherCover, pjnCaseWithOtherDependence } = legalCaseObj;
const { defaultCredential } = credentialObj;

const generateNewToken = async () => {
  token = await generateToken();
};

describe('legalCases controller', () => {
  prepareTests('ubuntuTestingLegalCasesDB', generateNewToken, generateNewToken);
  describe('get legal cases', () => {
    test('It should get the legal cases correctly', async () => {
      const user = await User.findOne();
      const credential = await createCredential(defaultCredential, user);
      const workspace = await createWorkspace();
      await Workspace.findOneAndUpdate({}, { $push: { credentials: credential.id } });
      await User.findByIdAndUpdate(user.id, { $set: { workspace: workspace.id } });
      await createManyLegalCases(5, user, { ...pjnCase, credential: credential.id });
      const response = await authRequest(token, 'get', '/legalCases?caseType=pjnFile');
      expect(response.statusCode).toBe(200);
      expect(response.body.result.length).toBe(5);
      expect(response.body.total).toBe(5);
    });
    test('It should get the legal cases sorted desc by lastAction', async () => {
      const user = await User.findOne();
      const workspace = await createWorkspace();
      await User.findByIdAndUpdate(user.id, { $set: { workspace: workspace.id } });
      const credential = await createCredential(defaultCredential, user);
      await Workspace.findOneAndUpdate({}, { $push: { credentials: credential.id } });
      await User.findByIdAndUpdate(user.id, { $set: { workspace: workspace.id } });
      const legalCasesSorted = (
        await createManySequentialLegalCases(5, user, { ...pjnCase, credential: credential.id })
      ).sort((a, b) => new Date(a.lastAction) - new Date(b.lastAction));
      const response = await authRequest(
        token,
        'get',
        '/legalCases?caseType=pjnFile&legalcases[sort][caseType.typeFields.lastAction]=1'
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.result.length).toBe(5);
      legalCasesSorted.forEach((legalCase, index) => {
        expect(response.body.result[index].id).toBe(legalCase.id);
      });
    });
    test('It should get an empty array if there are no legal cases', async () => {
      const workspace = await createWorkspace();
      await User.findOneAndUpdate({}, { $set: { workspace: workspace.id } });
      const response = await authRequest(token, 'get', '/legalCases?caseType=pjnFile');
      expect(response.statusCode).toBe(200);
      expect(response.body.result.length).toBe(0);
    });
  });
  describe('import legal cases', () => {
    test('It should import the legal cases correctly', async () => {
      const { id } = await createCredential();
      const response = await authRequest(token, 'post', '/legalCases', {
        credentialId: id
      });
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('PJN files imported successfully');
    });
  });
  describe('update legal case', () => {
    test('It should update the legal case correctly', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(token, 'put', `/legalCases/${id}`, {
        isArchived: true
      });
      const savedLegalCase = await LegalCase.findById(id);
      expect(response.statusCode).toBe(201);
      expect(savedLegalCase.isArchived).toBeTruthy();
    });
    test('it should fail if the legal case does not exist', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const response = await authRequest(token, 'put', '/legalCases/41224d776a326fb40f000001', {
        isArchived: true
      });
      expect(response.body[0].message).toEqual(
        'The legalCase with id 41224d776a326fb40f000001 was not found'
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1042');
    });
    test('It should fail because body has invalid keys: caseType.type', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(token, 'put', `/legalCases/${id}`, {
        caseType: { type: 'pjnFile' }
      });
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: ${CASE_INVALID_FIELDS_TO_UPDATE} cannot be updated`
      );
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1046');
    });
    test('It should fail because body has invalid keys: id', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(token, 'put', `/legalCases/${id}`, {
        id: '41224d776a326fb40f000001'
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1046');
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: ${CASE_INVALID_FIELDS_TO_UPDATE} cannot be updated`
      );
    });
    test('It should fail because body has invalid keys: lawyer', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(token, 'put', `/legalCases/${id}`, {
        lawyer: '41224d776a326fb40f000001'
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1046');
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: ${CASE_INVALID_FIELDS_TO_UPDATE} cannot be updated`
      );
    });
    test('It should fail because user is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      const workspace = await associateOtherUserToWorkspace(otherUser);
      const user = await User.findOne();
      await associateUserToWorkspace(user, workspace);
      const { id } = await createLegalCase(pjnCase, otherUser);
      const response = await authRequest(token, 'put', `/legalCases/${id}`, {
        isArchived: true
      });

      expect(response.body[0].message).toEqual('User does not have access to this case');
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
    });
    test('It should fail because user is not associated to workspace', async () => {
      const response = await authRequest(token, 'put', '/legalCases/41224d776a326fb40f000001', {
        isArchived: true
      });

      expect(response.body[0].message).toEqual('No workspace found for current user');
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1099');
    });
  });
  describe('get involved files', () => {
    test('It should get the involved files correctly', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id: involvedFileId } = await createLegalCase(pjnCase, user);
      const { id } = await createLegalCaseWithInvolvedFiles(pjnCase, user, [involvedFileId]);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${id}/listField?listFieldType=involvedFiles`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(1);
    });
    test('It should get an empty array if there are no involved files', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${id}/listField?listFieldType=involvedFiles`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(0);
    });
    test('It should get the involved files filtered by cover', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id: involvedFileId } = await createLegalCase(pjnCase, user);
      const { id: involvedFileId2 } = await createLegalCase(pjnCase, user);
      const { id: otherInvolvedFileId } = await createLegalCase(pjnCaseWithOtherCover, user);
      const { id } = await createLegalCaseWithInvolvedFiles(pjnCase, user, [
        involvedFileId,
        involvedFileId2,
        otherInvolvedFileId
      ]);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${id}/listField?listFieldType=involvedFiles&involvedFiles[filter][caseType.typeFields.cover]=${pjnCase.caseType.typeFields.cover}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(2);
    });
    test('It should get the involved files filtered by cover or dependence', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id: involvedFileId } = await createLegalCase(pjnCase, user);
      const { id: involvedFileId2 } = await createLegalCase(pjnCaseWithOtherDependence, user);
      const { id: otherInvolvedFileId } = await createLegalCase(pjnCaseWithOtherCover, user);
      const { id } = await createLegalCaseWithInvolvedFiles(pjnCase, user, [
        involvedFileId,
        involvedFileId2,
        otherInvolvedFileId
      ]);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${id}/listField?listFieldType=involvedFiles&involvedFiles[filter][or][0][caseType.typeFields.cover]=` +
          `${pjnCaseWithOtherCover.caseType.typeFields.cover}&involvedFiles[filter][or][1][caseType.typeFields.dependence]=` +
          `${pjnCaseWithOtherDependence.caseType.typeFields.dependence}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(2);
    });
    test('It should fail if lawyer is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const { id } = await createLegalCase(pjnCase, otherUser);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${id}/listField?listFieldType=involvedFiles`
      );

      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
    test('It should fail if the list field type is not valid', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(token, 'get', `/legalCases/${id}/listField?listFieldType=invalid`);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1049');
      expect(response.body[0].message).toEqual('invalid is not a valid list field type');
    });
  });
  describe('leave note', () => {
    it('should fail if case does not exist', async () => {
      const user = await User.findOne();
      const workspace = await createWorkspace();
      await User.findByIdAndUpdate(user.id, { $set: { workspace: workspace.id } });
      const response = await authRequest(token, 'put', '/legalCases/41224d776a326fb40f000001/leaveNote');
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1042');
      expect(response.body[0].message).toEqual(
        'The legalCase with id 41224d776a326fb40f000001 was not found'
      );
    });

    it('should add case to leaveNoteCases of workspace', async () => {
      const user = await User.findOne();
      const workspace = await createWorkspace();
      await User.findByIdAndUpdate(user.id, { $set: { workspace: workspace.id, 'role.type': ROLES.OWNER } });
      const { id } = await createLegalCase(pjnCase, user);
      await Workspace.findByIdAndUpdate(workspace.id, { importedCases: [id] });
      const response = await authRequest(token, 'put', `/legalCases/${id}/leaveNote`);

      const updatedWorkspace = await Workspace.findById(workspace.id);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toEqual('Added file to leave notes queue');
      expect(updatedWorkspace.leaveNoteCases.length).toBe(1);
      expect(updatedWorkspace.leaveNoteCases[0].toString()).toBe(id.toString());
    });

    it('should remove case from leaveNoteCases of workspace if its already there', async () => {
      const user = await User.findOne();
      const workspace = await createWorkspace();
      await User.findByIdAndUpdate(user.id, { $set: { workspace: workspace.id, 'role.type': ROLES.OWNER } });
      const { id } = await createLegalCase(pjnCase, user);
      await Workspace.findByIdAndUpdate(workspace.id, { leaveNoteCases: [id], importedCases: [id] });
      const response = await authRequest(token, 'put', `/legalCases/${id}/leaveNote`);

      const updatedWorkspace = await Workspace.findById(workspace.id);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toEqual('Added file to leave notes queue');
      expect(updatedWorkspace.leaveNoteCases.length).toBe(0);
    });
  });
});
