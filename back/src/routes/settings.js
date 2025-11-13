import health from '#controllers/health_check.js';
import getSettings from '#controllers/settings.js';

const createSettingsRoutes = app => {
  app.get('/health', health);
  app.get('/settings', [], getSettings);
};

export default createSettingsRoutes;
