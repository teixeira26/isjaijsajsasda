import '../../../mocks/index.js';

import evidenceObj from '../../../mocks/evidences.js';
import { authRequest, generateToken } from '../../../helpers/request.js';
import { compareFields, prepareTests } from '../../../helpers/tests.js';
import legalCaseObj from '../../../mocks/legalCases.js';
import User from '../../../../src/models/users.js';
import { createLegalCase } from '../../../factories/legalCases.js';
import { createManyEvidences, createPjnEvidence } from '../../../factories/evidences.js';
import { createOtherUser } from '../../../factories/users.js';
import { PjnEvidence } from '../../../../src/models/pjn/pjnEvidence/pjnEvidence.js';
import { INFORMATIVE_EVIDENCE_STATUS } from '../../../../src/constants/pjn/evidences.js';
import { EVIDENCE_IMMUTABLE_FIELDS } from '../../../../src/validations/legalCases.js';
import { associateOtherUserToWorkspace, createWorkspace } from '../../../factories/workspaces.js';

let token = '';
let workspace = null;
// eslint-disable-next-line id-length
const { pjnExpertEvidence, pjnInformativeEvidence, pjnExpertEvidenceWithInvalidTypeFieldKey } = evidenceObj;
const { pjnCase } = legalCaseObj;

const generateNewToken = async () => {
  token = await generateToken();
  workspace = await createWorkspace();
  await User.findOneAndUpdate({}, { $set: { workspace: workspace.id } });
};

describe('evidences controller', () => {
  prepareTests('ubuntuTestingEvidencesDB', generateNewToken, generateNewToken);
  describe('get file evidences', () => {
    test('It should get the file evidences correctly', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      await createManyEvidences(5, pjnExpertEvidence, aLegalCase, workspace.id);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${aLegalCase.id}/listField?listFieldType=evidences`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(5);
    });
    test('It should get the file evidences filtered by evidenceType', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      await createManyEvidences(3, pjnExpertEvidence, aLegalCase, workspace.id);
      await createManyEvidences(2, pjnInformativeEvidence, aLegalCase, workspace.id);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${aLegalCase.id}/listField?listFieldType=evidences&pjnevidences[filter][evidenceType.type]=${pjnInformativeEvidence.evidenceType.type}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(2);
    });
    test('It should get empty if evidences are of another workspace', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      const anotherWorkspace = await createWorkspace(undefined, { email: 'random@email.com' });
      await createManyEvidences(5, pjnExpertEvidence, aLegalCase, anotherWorkspace.id);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${aLegalCase.id}/listField?listFieldType=evidences`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(0);
    });
    test('It should fail if lawyer is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const { id } = await createLegalCase(pjnCase, otherUser);
      const response = await authRequest(token, 'get', `/legalCases/${id}/listField?listFieldType=evidences`);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
  });
  describe('create file evidence', () => {
    test('It should create the file evidences correctly', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'post',
        `/legalCases/${aLegalCase.id}/evidences`,
        pjnExpertEvidence
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('PJN evidence created successfully');
      const savedPjnEvidence = await PjnEvidence.findOne();
      compareFields(savedPjnEvidence, pjnExpertEvidence, true);
    });
    test('It should fail if lawyer is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const { id } = await createLegalCase(pjnCase, otherUser);
      const response = await authRequest(token, 'post', `/legalCases/${id}/evidences`, {});
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
    test('It should fail because body has invalid keys', async () => {
      const user = await User.findOne();
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(token, 'post', `/legalCases/${id}/evidences`, {
        fakeKey: 'fakeKey'
      });
      expect(response.body[0].message).toEqual('There are invalid fields in body');
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1050');
    });
    test('It should fail because the part is invalid for the evidence type', async () => {
      const user = await User.findOne();
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(token, 'post', `/legalCases/${id}/evidences`, {
        ...pjnExpertEvidence,
        state: INFORMATIVE_EVIDENCE_STATUS.REITERATED
      });
      expect(response.statusCode).toBe(503);
      expect(response.body[0].internal_code).toBe('1138');
      expect(response.body[0].message).toEqual(
        'PjnEvidence validation failed: state: Validator failed for path `state` with value `Reiterado`'
      );
    });
    test('It should fail because body has invalid typeFields keys', async () => {
      const user = await User.findOne();
      const { id } = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'post',
        `/legalCases/${id}/evidences`,
        pjnExpertEvidenceWithInvalidTypeFieldKey
      );
      expect(response.body[0].message).toEqual('There are invalid fields in body');
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1051');
    });
  });
  describe('delete file evidence', () => {
    test('It should delete the evidence correctly', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      const pjnEvidence = await createPjnEvidence(pjnExpertEvidence, aLegalCase, workspace.id);
      const response = await authRequest(
        token,
        'delete',
        `/legalCases/${aLegalCase.id}/evidences/${pjnEvidence.id}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('PJN evidence deleted successfully');
      const savedPjnEvidecence = await PjnEvidence.findOne({ _id: pjnEvidence.id });
      expect(savedPjnEvidecence).toBeNull();
    });
    test('It should fail if lawyer is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const { id } = await createLegalCase(pjnCase, otherUser);
      const pjnEvidence = await createPjnEvidence(pjnExpertEvidence, id, workspace.id);
      const response = await authRequest(token, 'delete', `/legalCases/${id}/evidences/${pjnEvidence.id}`);
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
    test('It should fail because the evidence does not exist', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'delete',
        `/legalCases/${aLegalCase.id}/evidences/41224d776a326fb40f000001`
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1055');
      expect(response.body[0].message).toEqual(
        'The PjnEvidence with id 41224d776a326fb40f000001 was not found'
      );
    });
  });
  describe('update evidence', () => {
    test('It should update the evidence correctly', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      const { id } = await createPjnEvidence(pjnExpertEvidence, aLegalCase, workspace.id);
      const response = await authRequest(token, 'put', `/legalCases/${aLegalCase.id}/evidences/${id}`, {
        pdfUrl: 'otherPdfUrl'
      });
      const savedEvidence = await PjnEvidence.findById(id);
      expect(response.statusCode).toBe(201);
      expect(savedEvidence.pdfUrl).toBe('otherPdfUrl');
    });
    test('it should fail if the evidence does not exist', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'put',
        `/legalCases/${aLegalCase.id}/evidences/41224d776a326fb40f000001`,
        {
          pdfUrl: 'otherPdfUrl'
        }
      );
      expect(response.body[0].message).toEqual(
        'The pjnevidence with id 41224d776a326fb40f000001 was not found'
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1060');
    });
    test('It should fail because body has invalid keys: id', async () => {
      const user = await User.findOne();
      const aLegalCase = await createLegalCase(pjnCase, user);
      const { id } = await createPjnEvidence(pjnExpertEvidence, aLegalCase, workspace.id);
      const response = await authRequest(token, 'put', `/legalCases/${aLegalCase.id}/evidences/${id}`, {
        id: '41224d776a326fb40f000001'
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1046');
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: ${EVIDENCE_IMMUTABLE_FIELDS} cannot be updated`
      );
    });
  });
});
