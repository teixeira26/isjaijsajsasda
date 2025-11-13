import { createScript } from './script.js';

import { checkScraperHealth } from '#scrapers/pjn/healthCheck.js';

createScript('health check', checkScraperHealth);
