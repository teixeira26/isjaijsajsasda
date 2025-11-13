import { getUser, updateUser } from '#controllers/users.js';
import { authenticateUser as authenticate } from '#middlewares/auth.js';
import { throwValidationErrors } from '#middlewares/params.js';

const createMeRoutes = app => {
  app.get('/me', [authenticate], getUser);
  app.put('/me', [authenticate, throwValidationErrors], updateUser);
};

export default createMeRoutes;
