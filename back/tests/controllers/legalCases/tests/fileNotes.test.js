import '../../../mocks/index.js';
import '../../../mocks/axios.js';

import { authRequest, generateToken } from '../../../helpers/request.js';
import { createLegalCase } from '../../../factories/legalCases.js';
import { prepareTests } from '../../../helpers/tests.js';
import legalCaseObj from '../../../mocks/legalCases.js';
import notesObj from '../../../mocks/fileNotes.js';
import User from '../../../../src/models/users.js';
import { createManyNotes, createNote } from '../../../factories/fileNotes.js';
import { createOtherUser } from '../../../factories/users.js';
import { LIST_FIELD_EDITABLE_FIELDS } from '../../../../src/validations/pjn.js';
import { PJN_FILE_ARRAY_FIELD_NAME } from '../../../../src/constants/pjn/pjn.js';
import { associateOtherUserToWorkspace, associateUserToWorkspace } from '../../../factories/workspaces.js';

let token = '';

const { pjnCase } = legalCaseObj;
const { defaultNote, otherDefaultNote, updateNoteObj } = notesObj;

const generateNewToken = async () => {
  token = await generateToken();
};

describe('file notes controller', () => {
  prepareTests('ubuntuTestingFileNotesDB', generateNewToken, generateNewToken);

  describe('get pjn notes', () => {
    test('It should get the notes correctly', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      await createManyNotes(5, defaultNote, legalCase);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=notes`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(5);
    });
    test('It should get the note filtered', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      await createManyNotes(5, defaultNote, legalCase);
      await createManyNotes(2, otherDefaultNote, legalCase);
      const noteFilterKey = 'intervener';
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=notes&pjnnotes[filter][${noteFilterKey}]=${otherDefaultNote[noteFilterKey]}`
      );
      expect(response.statusCode).toBe(200);
      expect(response.body.length).toBe(2);
    });
    test('It should get an empty array if there are no notes', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'get',
        `/legalCases/${legalCase.id}/listField?listFieldType=notes`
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
        `/legalCases/${legalCase.id}/listField?listFieldType=notes`
      );
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
  });

  describe('update pjn note', () => {
    test('It should fail if lawyer is not the owner of the legal case', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const legalCase = await createLegalCase(pjnCase, otherUser);
      const { id } = await createNote(defaultNote, legalCase);
      const response = await authRequest(token, 'put', `/legalCases/${legalCase.id}/listField/${id}`, {
        listFieldType: PJN_FILE_ARRAY_FIELD_NAME.NOTES
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
    test('It should fail because body has invalid keys', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      const { id } = await createNote(defaultNote, legalCase);
      const response = await authRequest(token, 'put', `/legalCases/${legalCase.id}/listField/${id}`, {
        listFieldType: PJN_FILE_ARRAY_FIELD_NAME.NOTES,
        ...updateNoteObj
      });
      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1056');
      expect(response.body[0].message).toEqual(
        `There are invalid fields in body: only ${
          LIST_FIELD_EDITABLE_FIELDS[PJN_FILE_ARRAY_FIELD_NAME.NOTES]
        } can be updated`
      );
    });
    test('it should fail if the note does not exist', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      const response = await authRequest(
        token,
        'put',
        `/legalCases/${legalCase.id}/listField/41224d776a326fb40f000001`,
        { listFieldType: PJN_FILE_ARRAY_FIELD_NAME.NOTES, ...updateNoteObj }
      );
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1054');
      expect(response.body[0].message).toEqual('The notes with id 41224d776a326fb40f000001 was not found');
    });
  });
});
