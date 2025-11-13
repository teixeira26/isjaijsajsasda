import {
  addPublicPJNFile,
  searchPublicPjnFile,
  handlePythonPublicNotification,
  handlePythonPublicAddNotification,
  updateAllPublicPJNFiles
} from '../controllers/publicPjn.js';
import { authenticateUser as authenticate, isOwnerOrAdmin } from '../middlewares/auth.js';
import { validateSchemaAndFail } from '../middlewares/params.js';
import { publicSearchSchema } from '../schemas/index.js';
import mongoQueries from '../middlewares/mongo_queries.js';

import { pythonApiKeyMiddleware } from '#middlewares/api_key.js';

const createPublicPjnRoutes = app => {
  app.post(
    '/legalCases/public/search',
    [authenticate, validateSchemaAndFail(publicSearchSchema), isOwnerOrAdmin],
    searchPublicPjnFile
  );
  app.post('/legalCases/public/add/:id', [
    (req, res, next) => {
      console.log('🔸 Middleware 1 - authenticate - params:', req.params);
      console.log('🔸 Middleware 1 - authenticate - body:', req.body);
      next();
    },
    authenticate, 
    (req, res, next) => {
      console.log('🔸 Middleware 2 - after authenticate - user:', req.user?.id);
      next();
    },
    // ❌ Removido mongoQueries porque falla con id='null'
    // mongoQueries, 
    (req, res, next) => {
      console.log('🔸 Middleware 3 - after mongoQueries (skipped)');
      next();
    },
    isOwnerOrAdmin,
    (req, res, next) => {
      console.log('🔸 Middleware 4 - after isOwnerOrAdmin');
      next();
    }
  ], addPublicPJNFile);

  // Endpoint para notificaciones de Python para búsqueda pública
  app.post(
    '/api/python/public-search-notification',
    [pythonApiKeyMiddleware],
    handlePythonPublicNotification
  );

  // Endpoint para notificaciones de Python cuando termina de agregar expediente público
  app.post(
    '/api/python/public-add-notification',
    [
      (req, res, next) => {
        console.log('🔔 [ROUTE] Received request to /api/python/public-add-notification');
        console.log('🔔 [ROUTE] Headers:', req.headers);
        console.log('🔔 [ROUTE] Body:', req.body);
        next();
      },
      pythonApiKeyMiddleware
    ],
    handlePythonPublicAddNotification
  );

  // Endpoint para actualizar TODOS los expedientes públicos del workspace
  app.post(
    '/legalCases/public/updateAll',
    [authenticate, isOwnerOrAdmin],
    updateAllPublicPJNFiles
  );
};

export default createPublicPjnRoutes;
