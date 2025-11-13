import {
  getLegalCaseById,
  getLegalCases,
  importLegalCase,
  importLegalCases,
  updateLegalCaseById,
  executeUpdateCron,
  leaveNoteById,
  importLegalCaseInWorkspace,
  importMissingFileInfo,
  deleteLegalCase,
  handlePythonImportNotification,
  triggerUpdateAllLawyersFilesAndNotifications
} from '#controllers/legalCases.js';
import apiKeyMiddleware, { pythonApiKeyMiddleware } from '#middlewares/api_key.js';
import { authenticateUser as authenticate, isOwnerOrAdmin } from '#middlewares/auth.js';
import hasWorkspace from '#middlewares/hasWorkspace.js';
import { validateSchemaAndFail } from '#middlewares/params.js';
import { apiImportSchema, importLegalCasesSchema } from '#schemas/index.js';

const createLegalCasesRoutes = app => {
  app.post('/legalCases', [authenticate, validateSchemaAndFail(importLegalCasesSchema)], importLegalCases);
  app.get('/legalCases', [authenticate, hasWorkspace], getLegalCases);
  app.put('/legalCases/:id/import', [authenticate, hasWorkspace, isOwnerOrAdmin], importLegalCase);
  app.put('/legalCases/:id/leaveNote', [authenticate, hasWorkspace], leaveNoteById);
  app.get('/legalCases/:id', [authenticate], getLegalCaseById);
  app.put('/legalCases/:id', [authenticate, hasWorkspace], updateLegalCaseById);
  app.post('/legalCases/executeUpdateCron', [apiKeyMiddleware], executeUpdateCron);
  app.post(
    '/api/legalCases/import',
    [apiKeyMiddleware, validateSchemaAndFail(apiImportSchema)],
    importLegalCaseInWorkspace
  );
  app.post('/api/legalCases/importMissingInfo', [apiKeyMiddleware], importMissingFileInfo);
  app.delete('/legalCases/:id', [authenticate, hasWorkspace], deleteLegalCase);
  
  // Endpoint para Python - usa middleware simple
  app.post('/api/python/import-notification', [pythonApiKeyMiddleware], handlePythonImportNotification);
  
  // Endpoint para actualizar archivos y notificaciones
  app.post('/update-all-lawyers-files-and-notifications', [apiKeyMiddleware], triggerUpdateAllLawyersFilesAndNotifications);
};

export default createLegalCasesRoutes;
