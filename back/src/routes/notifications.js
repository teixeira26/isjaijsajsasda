import {
  deleteParticularNotificationConfig,
  getNotifications,
  importPjnNotifications,
  updateCaseNotification,
  updateNotification,
  sendUnnotifiedPjnNotificationsIndividually ,
  runPjnScraperNotification
} from '#controllers/notifications.js';
import { authenticateUser as authenticate } from '#middlewares/auth.js';
import apiKeyMiddleware from '#middlewares/api_key.js';

const createNotificationsRoutes = app => {
  app.post('/notifications', [authenticate], importPjnNotifications);
  app.get('/notifications', [authenticate], getNotifications);
  app.put('/notifications/:id', [authenticate], updateNotification);
  app.post('/legalCases/:id/notificationConfig', [authenticate], updateCaseNotification);
  app.delete('/legalCases/:id/notificationConfig', [authenticate], deleteParticularNotificationConfig);
  app.post('/notifications/send-unnotified-one-by-one', [apiKeyMiddleware], sendUnnotifiedPjnNotificationsIndividually);
  app.post('/notifications/scraper/run', [apiKeyMiddleware], runPjnScraperNotification);
};

export default createNotificationsRoutes;
