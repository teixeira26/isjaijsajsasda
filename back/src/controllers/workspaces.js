import { isEmptyObject } from '@Zerf-dev/utils';

import { catchRequest, endRequest } from '#helpers/request.js';
import {
  abandonWorkspaceFlow,
  acceptInvitationAndUpdateUser,
  createWorkspaceInDB,
  deleteWorkspaceFlow,
  removeMemberFromWorkspace,
  updateInvitationsOfWorkspace,
  validateAssignment
} from '#interactors/workspaces.js';
import { mapCredentials } from '#mappers/credentials.js';
import { mapInvitations, mapMembers, mapWorkspace, sortOrFilterMembers } from '#mappers/workspace.js';
import Workspace, { getInviteIdFromEmail } from '#models/workspaces.js';
import { composePromises } from '#utils/promises.js';
import { validateEntity } from '#validations/entities.js';
import User from '#models/users.js';
import {
  getInvitationValidations,
  getWorkspaceGetValidations,
  getWorkspaceInviteDeleteValidations,
  getDeleteUserFromWorkspaceValidations
} from '#validations/workspace.js';
import Assignment, { includesAssignee } from '#models/assignment.js';
import LegalCase from '#models/cases.js';
import Task from '#models/tasks.js';
import { sendLegalCaseAssignmentEmail } from '#mailers/assignments.js';
import { updateTasksCaseAssignments } from '#interactors/tasks.js';

export const createWorkspace = (req, res) => {
  const { workspaceName, workspacePicture, workspaceInvitees } = req.body;

  return composePromises([
    () => createWorkspaceInDB({ workspaceName, workspacePicture, workspaceInvitees, user: req.user }),
    workspace =>
      endRequest({
        response: { message: 'Workspace created successfully', id: workspace.id },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error creating workspace',
      internalCode: '1149'
    })
  );
};

export const getWorkspace = (req, res) =>
  composePromises([
    () => Workspace.findById(req.user.workspace),
    workspace => workspace.populate('subscription'),
    populatedWorkspace => endRequest({ response: mapWorkspace(populatedWorkspace), code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting workspace',
      internalCode: '1150'
    })
  );

export const getWorkspaceById = (req, res) =>
  composePromises([
    () => Workspace.findById(req.params.id),
    workspace => validateEntity(workspace, getWorkspaceGetValidations(workspace, req.params.id, req.user)),
    workspace =>
      endRequest({
        response: {
          ...mapWorkspace(workspace),
          inviteId: getInviteIdFromEmail(workspace, req.user.email)
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting workspace by id',
      internalCode: '1151'
    })
  );

export const acceptInvitation = (req, res) =>
  composePromises([
    () => Workspace.findById(req.params.id),
    workspace => validateEntity(workspace, getWorkspaceGetValidations(workspace, req.params.id, req.user)),
    workspace =>
      acceptInvitationAndUpdateUser(
        workspace,
        req.user,
        getInviteIdFromEmail(workspace, req.user.email).role
      ),
    () =>
      endRequest({
        response: { message: 'Invitation accepted successfully' },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error accepting invitation',
      internalCode: '1154'
    })
  );

export const deleteInvitationFromWorkspace = ({ params: { id, inviteId } }, res) =>
  composePromises([
    () => Workspace.findById(id),
    workspace => validateEntity(workspace, getWorkspaceInviteDeleteValidations(workspace, id, inviteId)),
    () =>
      Workspace.findByIdAndUpdate(
        id,
        { $pull: { inviteIds: { uuid: inviteId } } },
        { strict: false, runValidators: true }
      ),
    () => endRequest({ response: { message: 'Invitation deleted successfully' }, code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error deleting invitation from workspace',
      internalCode: '1157'
    })
  );

export const getInviteIdOfWorkspace = ({ params: { id, inviteId } }, res) =>
  composePromises([
    () => Workspace.findById(id),
    workspace => workspace.inviteIds.find(({ uuid }) => uuid === inviteId),
    result => endRequest({ response: result, code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting invite id of workspace',
      internalCode: '1155'
    })
  );

export const getCredentialsOfWorkspace = ({ user }, res) =>
  composePromises([
    () => Workspace.findById(user.workspace).populate('credentials', '-credentialType.typeFields.password'),
    workspace => endRequest({ response: mapCredentials(workspace.credentials), code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting credentials of workspace',
      internalCode: '1158'
    })
  );

export const getMembersOfWorkspace = ({ user, query: { workspace: membersQuery } }, res) =>
  composePromises([
    () =>
      Workspace.findById(user.workspace).populate(
        'members',
        '+role.type +name +surname +email +lastLogin +picture'
      ),
    workspace =>
      endRequest({
        response: [
          ...(isEmptyObject(membersQuery?.filter?.and?.[0]?.or?.[0]?.name?.regex || {})
            ? mapInvitations(workspace.inviteIds)
            : []),
          ...sortOrFilterMembers(mapMembers(workspace.members), membersQuery)
        ],
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error getting members of workspace',
      internalCode: '1159'
    })
  );

export const inviteToWorkspace = ({ body: { inviteIds }, user }, res) =>
  composePromises([
    () => Workspace.findById(user.workspace),
    workspace => validateEntity(workspace, getInvitationValidations(inviteIds)),
    workspace => updateInvitationsOfWorkspace(workspace, user, inviteIds),
    () => endRequest({ response: { message: 'Invitations sent successfully' }, code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error inviting to workspace',
      internalCode: '1161'
    })
  );

export const deleteMemberFromWorkspace = ({ params: { id }, user }, res) =>
  composePromises([
    () => User.findById(id),
    userToDelete => validateEntity(userToDelete, getDeleteUserFromWorkspaceValidations(id, user)),
    () => removeMemberFromWorkspace(id, user.workspace),
    () => endRequest({ response: { message: 'Member deleted successfully' }, code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error deleting member from workspace',
      internalCode: '1162'
    })
  );

export const abandonWorkspace = ({ user }, res) =>
  composePromises([
    () => Workspace.findById(user.workspace),
    workspace => abandonWorkspaceFlow(user, workspace),
    () => endRequest({ response: { message: 'Workspace abandoned successfully' }, code: 200, res })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error abandoning workspace',
      internalCode: '1166'
    })
  );

export const editWorkspace = ({ body: { name, picture }, user }, res) =>
  composePromises([
    () => Workspace.findByIdAndUpdate(user.workspace, { name, picture }),
    () => endRequest({ response: { message: 'Workspace updated successfully' }, code: 200, res })
  ])().catch(err => catchRequest({ err, res, message: 'Error editing workspace', internalCode: '1168' }));

export const deleteWorkspace = ({ user }, res) =>
  composePromises([
    () => Workspace.findById(user.workspace),
    workspace => deleteWorkspaceFlow(workspace),
    () => endRequest({ response: { message: 'Workspace deleted successfully' }, code: 200, res })
  ])().catch(err => catchRequest({ err, res, message: 'Error deleting workspace', internalCode: '1169' }));

export const assignToLegalCase = ({ body: { legalCaseId, assigneeId }, user }, res) =>
  composePromises([
    () => LegalCase.findById(legalCaseId),
    validateAssignment(user.workspace, legalCaseId, user),
    () =>
      Assignment.findOneAndUpdate(
        { legalCase: legalCaseId, workspace: user.workspace },
        { $addToSet: { assignees: assigneeId } },
        { new: true }
      ),
    assignment => updateTasksCaseAssignments(legalCaseId, user, assignment),
    assignment =>
      !!assignment?.assignees &&
      !includesAssignee(assignment, assigneeId) &&
      sendLegalCaseAssignmentEmail(legalCaseId, user, assigneeId),

    () => endRequest({ response: { message: 'Assignee added successfully' }, code: 200, res })
  ])().catch(err =>
    catchRequest({ err, res, message: 'Error assigning to legal case', internalCode: '1172' })
  );

export const unassignFromLegalCase = ({ body: { legalCaseId, assigneeId }, user }, res) =>
  composePromises([
    () => LegalCase.findById(legalCaseId),
    validateAssignment(user.workspace, legalCaseId, user),
    () =>
      Assignment.findOneAndUpdate(
        { legalCase: legalCaseId, workspace: user.workspace },
        { $pull: { assignees: assigneeId } },
        { new: true }
      ),
    assignment => updateTasksCaseAssignments(legalCaseId, user, assignment),
    () =>
      Task.updateMany(
        { legalCase: legalCaseId, workspace: user.workspace },
        { $pull: { assignees: assigneeId } }
      ),
    () => endRequest({ response: { message: 'Assignee removed successfully' }, code: 200, res })
  ])().catch(err =>
    catchRequest({ err, res, message: 'Error assigning to legal case', internalCode: '1174' })
  );
