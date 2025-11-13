import {
  abandonWorkspace,
  acceptInvitation,
  assignToLegalCase,
  createWorkspace,
  deleteInvitationFromWorkspace,
  deleteMemberFromWorkspace,
  deleteWorkspace,
  editWorkspace,
  getCredentialsOfWorkspace,
  getInviteIdOfWorkspace,
  getMembersOfWorkspace,
  getWorkspace,
  getWorkspaceById,
  inviteToWorkspace,
  unassignFromLegalCase
} from '#controllers/workspaces.js';
import { authenticateUser as authenticate, isOwner, isOwnerOrAdmin } from '#middlewares/auth.js';
import hasWorkspace from '#middlewares/hasWorkspace.js';
import mongoQueries from '#middlewares/mongo_queries.js';
import { validateSchemaAndFail } from '#middlewares/params.js';
import {
  assignToLegalCaseSchema,
  invitationSchema,
  workspaceEditionSchema,
  workspaceSchema
} from '#schemas/index.js';

const createWorkspaceRoutes = app => {
  app.get('/workspace', [authenticate, hasWorkspace], getWorkspace);
  app.post('/workspace', [authenticate, validateSchemaAndFail(workspaceSchema)], createWorkspace);
  app.delete('/workspace', [authenticate, hasWorkspace, isOwner], deleteWorkspace);
  app.put(
    '/workspace',
    [authenticate, hasWorkspace, isOwnerOrAdmin, validateSchemaAndFail(workspaceEditionSchema)],
    editWorkspace
  );
  app.get('/workspace/credentials', [authenticate, hasWorkspace], getCredentialsOfWorkspace);
  app.get('/workspace/members', [authenticate, hasWorkspace], getMembersOfWorkspace);
  app.get('/workspace/:id', [authenticate, mongoQueries], getWorkspaceById);
  app.post('/workspace/:id/accept', [authenticate, mongoQueries], acceptInvitation);
  app.delete('/workspace/:id/invite/:inviteId', [mongoQueries], deleteInvitationFromWorkspace);
  app.get('/workspace/:id/invite/:inviteId', [mongoQueries], getInviteIdOfWorkspace);
  app.post(
    '/workspace/invite',
    [authenticate, hasWorkspace, isOwnerOrAdmin, validateSchemaAndFail(invitationSchema)],
    inviteToWorkspace
  );
  app.delete(
    '/workspace/members/:id',
    [authenticate, hasWorkspace, isOwnerOrAdmin, mongoQueries],
    deleteMemberFromWorkspace
  );
  app.post('/workspace/abandon', [authenticate, hasWorkspace], abandonWorkspace);
  app.post(
    '/workspace/assign',
    [authenticate, hasWorkspace, validateSchemaAndFail(assignToLegalCaseSchema)],
    assignToLegalCase
  );
  app.post(
    '/workspace/unassign',
    [authenticate, hasWorkspace, validateSchemaAndFail(assignToLegalCaseSchema)],
    unassignFromLegalCase
  );
};

export default createWorkspaceRoutes;
