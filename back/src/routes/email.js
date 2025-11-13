import { sendEmail } from '#controllers/email.js';
import apiKeyMiddleware from '#middlewares/api_key.js';

const createEmailRoutes = app => {
  app.post('/send-email', [apiKeyMiddleware], sendEmail);
};

export default createEmailRoutes;