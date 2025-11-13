import { downloadMissingPDFs, updateMissingLegalCaseActions } from '#controllers/legalCases.js';
import {
  createPjnEvidence,
  deletePjnEvidence,
  getListFieldByFileId,
  updateListFieldById,
  updatePjnEvidence,
  updateAction,
  executeLeaveNoteCron
} from '#controllers/pjn.js';
import apiKeyMiddleware from '#middlewares/api_key.js';
import { authenticateUser as authenticate } from '#middlewares/auth.js';
import hasWorkspace from '#middlewares/hasWorkspace.js';

const createPjnRoutes = app => {
  app.get('/legalCases/:id/listField', [authenticate], getListFieldByFileId);
  app.put('/legalCases/:legalCaseId/listField/:id', [authenticate], updateListFieldById);
  app.post('/legalCases/:id/evidences', [authenticate, hasWorkspace], createPjnEvidence);
  app.put('/legalCases/:legalCaseId/evidences/:id', [authenticate, hasWorkspace], updatePjnEvidence);
  app.delete('/legalCases/:legalCaseId/evidences/:id', [authenticate, hasWorkspace], deletePjnEvidence);
  app.put('/actions/:id', [authenticate], updateAction);
  app.post('/legalCases/executeLeaveNoteCron', [apiKeyMiddleware], executeLeaveNoteCron);
  app.post('/api/legalCases/importMissingActions', [apiKeyMiddleware], updateMissingLegalCaseActions);
  app.post('/api/legalCases/downloadMissingPDFs', [apiKeyMiddleware], downloadMissingPDFs);
};

export default createPjnRoutes;
