import '../../../mocks/index.js';

import { publicRequest } from '../../../helpers/request.js';
import { prepareTests } from '../../../helpers/tests.js';
import { createAudit } from '../../../factories/audits.js';
import auditObj from '../../../mocks/audit.js';

describe('scraperHealth controller', () => {
  prepareTests('ubuntuTestingScraperHealthDB');
  describe('get scraper health', () => {
    test('should be healthy if no audit is created for it', async () => {
      const response = await publicRequest('get', '/scraper_health');
      expect(response.statusCode).toBe(200);
      expect(response.body.isHealthy).toBeTruthy();
    });

    test('shouldnt be healthy if last audit is unresolved', async () => {
      await createAudit();
      const response = await publicRequest('get', '/scraper_health');
      expect(response.statusCode).toBe(200);
      expect(response.body.isHealthy).toBeFalsy();
    });

    test('should be healthy if last audit is resolved', async () => {
      await createAudit();
      await createAudit({ ...auditObj, unresolved: false });
      const response = await publicRequest('get', '/scraper_health');
      expect(response.statusCode).toBe(200);
      expect(response.body.isHealthy).toBeTruthy();
    });
  });
});
