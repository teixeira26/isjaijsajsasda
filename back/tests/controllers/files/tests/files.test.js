import '../../../mocks/index.js';

import { getSignedUrlPromiseMock, getWriteSignedUrlPromiseMock } from '../../../mocks/s3.js';
import { authRequest, generateToken } from '../../../helpers/request.js';
import { prepareTests } from '../../../helpers/tests.js';
import { createPjnAction } from '../../../factories/actions.js';
import User from '../../../../src/models/users.js';
import legalCaseObj from '../../../mocks/legalCases.js';
import { createLegalCase } from '../../../factories/legalCases.js';
import actionObj from '../../../mocks/actions.js';
import { createOtherUser } from '../../../factories/users.js';
import { associateOtherUserToWorkspace, associateUserToWorkspace } from '../../../factories/workspaces.js';

let token = '';
const { pjnCase } = legalCaseObj;
const { pjnAction } = actionObj;

const generateNewToken = async () => {
  token = await generateToken();
};

describe('files', () => {
  prepareTests('ubuntuTestingFilesDB', generateNewToken, generateNewToken);

  describe('S3 write signed URL controller', () => {
    beforeEach(() => {
      getSignedUrlPromiseMock.mockClear();
    });

    test('It should have called s3SignedUrl', async () => {
      const response = await authRequest(token, 'post', '/files/write_signed_url', {
        name: 'test',
        extension: 'png'
      });

      expect(getWriteSignedUrlPromiseMock).toHaveBeenCalled();
      expect(response.body).toMatchObject({ url: 'test.com', fields: {} });
    });
  });

  describe('S3 read signed URL controller', () => {
    beforeEach(() => {
      getSignedUrlPromiseMock.mockClear();
    });

    test('It should have called s3SignedUrl', async () => {
      const user = await User.findOne();
      await associateUserToWorkspace(user);
      const legalCase = await createLegalCase(pjnCase, user);
      const action = await createPjnAction(pjnAction, legalCase);
      const response = await authRequest(token, 'post', '/files/read_signed_url', {
        filename: 'test',
        extension: 'pdf',
        entity: 'actions',
        entityId: action?.id
      });

      expect(getSignedUrlPromiseMock).toHaveBeenCalled();
      expect(response.body).toMatchObject({ url: 'test.com', fields: {} });
    });

    test('It should fail if the user is not the owner of the pdf', async () => {
      const otherUser = await createOtherUser();
      await associateOtherUserToWorkspace(otherUser);
      const legalCase = await createLegalCase(pjnCase, otherUser);
      const action = await createPjnAction(pjnAction, legalCase);
      const response = await authRequest(token, 'post', '/files/read_signed_url', {
        filename: 'test',
        extension: 'pdf',
        entity: 'actions',
        entityId: action?.id
      });

      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1048');
      expect(response.body[0].message).toEqual('User does not have access to this case');
    });
  });

  describe('download csv', () => {
    it('downloads csv correctly', async () => {
      const headers = ['order', 'name', 'adress', 'phone'];

      const data = ['1', 'Lorem Ipsum', 'Calle Falsa 123', '+54-1123456789'];

      const headersDataObject = [
        Object.fromEntries(headers.map((_, index) => [headers[index], data[index]]))
      ];

      const response = await authRequest(token, 'post', '/files/csv', { data: headersDataObject });

      expect(response.status).toBe(200);

      const splittedCSV = response.res.text.split(/\n/);
      const resHeaders = splittedCSV[0].split(',');
      const resData = splittedCSV[1].split(',');
      expect(resHeaders).toStrictEqual(headers);
      expect(resData).toStrictEqual(data);
    });
  });
});
