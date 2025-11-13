import { createCredential, getCredentials, deleteCredentials } from '#controllers/credentials.js';
import { authenticateUser as authenticate } from '#middlewares/auth.js';
import { throwValidationErrors, validateSchemaAndFail } from '#middlewares/params.js';
import { credentialsSchema } from '#schemas/index.js';

const createCredentialRoutes = app => {
  app.post(
    '/credentials',
    [authenticate, throwValidationErrors, validateSchemaAndFail(credentialsSchema)],
    createCredential
  );
  app.get('/credentials', [authenticate], getCredentials);
  app.delete('/credentials/:id', [authenticate], deleteCredentials);
};

export default createCredentialRoutes;
