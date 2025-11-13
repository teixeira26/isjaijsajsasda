import '../../../mocks/index.js';

import { authRequest, generateToken } from '../../../helpers/request.js';
import settingsObj from '../../../mocks/settings.js';
import { createSettings } from '../../../factories/settings.js';
import { prepareTests } from '../../../helpers/tests.js';

let token = '';

const generateNewToken = async () => {
  token = await generateToken();
};

describe('settings controller', () => {
  prepareTests('ubuntuTestingFilesDB', generateNewToken, generateNewToken);
  describe('get settings', () => {
    test('should get the settings correctly', async () => {
      await createSettings();
      const response = await authRequest(token, 'get', '/settings');
      expect(response.statusCode).toBe(200);
      expect(response.body.brandPrimary).toEqual(settingsObj.brandPrimary);
    });
    test('should fail if there is no settings in the db', async () => {
      const response = await authRequest(token, 'get', '/settings');
      expect(response.statusCode).toBe(404);
      expect(response.body[0].internal_code).toBe('1039');
    });
  });
});
