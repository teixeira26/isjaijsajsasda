import {
  saveUser,
  getUsers,
  updateUserById,
  getUserById,
  signIn,
  checkEmail,
  sendWelcomeEmail
} from '#controllers/users.js';
import mongoQueries from '#middlewares/mongo_queries.js';
import newActiveUser from '#middlewares/users.js';
import checkJwt from '#utils/check_jwt.js';
import { authenticateUser as authenticate, isOwnerOrAdmin } from '#middlewares/auth.js';
import { validateSchemaAndFail } from '#middlewares/params.js';
import { usersSchema, signInSchema, checkEmailSchema } from '#schemas/index.js';
import hasWorkspace from '#middlewares/hasWorkspace.js';

const createUsersRoutes = app => {
  app.post('/users', [validateSchemaAndFail(usersSchema), newActiveUser], saveUser);

  app.post('/sign_in', [checkJwt(), validateSchemaAndFail(signInSchema)], signIn);
  app.get('/check_email', [validateSchemaAndFail(checkEmailSchema)], checkEmail);
  app.post('/send_welcome_email', [authenticate], sendWelcomeEmail);

  app.get('/users', [authenticate], getUsers);
  app.get('/users/:id', [authenticate, mongoQueries], getUserById);
  app.put('/admin/users/:id', [authenticate, isOwnerOrAdmin, hasWorkspace, mongoQueries], updateUserById);
};

export default createUsersRoutes;
