import { getChatContext, postChatMessage } from '#controllers/chat.js';
import { authenticateUser as authenticate } from '#middlewares/auth.js';
import hasWorkspace from '#middlewares/hasWorkspace.js';
import { validateSchemaAndFail } from '#middlewares/params.js';
import chatMessageSchema from '#schemas/chat.js';

const createChatRoutes = (app) => {
  app.get('/chat/context', [authenticate, hasWorkspace], getChatContext);
  app.post('/chat', [authenticate, hasWorkspace, validateSchemaAndFail(chatMessageSchema)], postChatMessage);
};

export default createChatRoutes;