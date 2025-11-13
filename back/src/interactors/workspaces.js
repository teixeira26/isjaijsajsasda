import { inspect } from 'util';

import { t as translation } from 'i18next';
import { removeDuplicates } from '@Zerf-dev/utils';

import { logger } from '#logger';

import { MAILCHIMP_TEMPLATES } from '#constants/mailchimp.js';
import User from '#models/users.js';
import Workspace from '#models/workspaces.js';
import { sendMailWithTemplate } from '#services/mailchimp.js';
import { mapWorkspaceInvitationContent } from '#mappers/mailchimp.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { composePromises } from '#utils/promises.js';
import { mapInviteIds } from '#mappers/invitation.js';
import { findOneEntityAndAddToSet, findOneEntityAndPull, idsAreEqual } from '#utils/mongoose.js';
import { flatMap } from '#utils/array/index.js';
import RequestError from '#errors/request.js';
import { validateEntity } from '#validations/entities.js';
import { getAssignOrLeaveNoteFileValidations } from '#validations/legalCases.js';
import LegalCase from '#models/cases.js';
import DeletedLegalCase from '#models/deletedLegalCases.js';

const sendInviteEmail = ({ email, workspace, user, uuid }) =>
  sendMailWithTemplate(
    [email],
    MAILCHIMP_TEMPLATES.WORKSPACE_INVITATION,
    translation('Email:workspaceInvitation'),
    mapWorkspaceInvitationContent(workspace, user, uuid)
  );

export const sendInvitesAndUpdateUser = (workspace, user) =>
  composePromises([
    () => findEntityByIdAndUpdate(user, { workspace: workspace.id, role: { type: 'owner' } }, User),
    () =>
      Promise.all(
        workspace.inviteIds.map(({ email, uuid }) => sendInviteEmail({ email, workspace, user, uuid }))
      ),
    () => workspace
  ])();

export const createWorkspaceInDB = ({ workspaceName, workspacePicture, workspaceInvitees, user }) =>
  composePromises([
    () =>
      Workspace.create({
        name: workspaceName,
        picture: workspacePicture,
        owner: user.id,
        members: [user.id],
        inviteIds: mapInviteIds(workspaceInvitees)
      }),
    workspace => sendInvitesAndUpdateUser(workspace, user)
  ])();

export const acceptInvitationAndUpdateUser = (workspace, user, role) =>
  composePromises([
    () =>
      Workspace.findByIdAndUpdate(
        workspace.id,
        {
          $pull: { inviteIds: { email: user.email } },
          $addToSet: { members: user.id, credentials: { $each: user.credentials } }
        },
        { strict: false, runValidators: true }
      ),
    () => findEntityByIdAndUpdate(user, { workspace: workspace.id, role: { type: role } }, User)
  ])();

export const updateInvitationsOfWorkspace = (workspace, user, inviteIds) =>
  composePromises([
    () =>
      findOneEntityAndPull(
        Workspace,
        { _id: workspace.id },
        { inviteIds: { email: { $in: mapInviteIds(inviteIds).map(({ email }) => email) } } }
      ),
    () =>
      findOneEntityAndAddToSet(
        Workspace,
        { _id: workspace.id },
        { inviteIds: { $each: mapInviteIds(inviteIds) } }
      ),
    () =>
      Promise.all(
        inviteIds.map(({ email, inviteId }) => sendInviteEmail({ email, workspace, user, uuid: inviteId }))
      )
  ])();

// eslint-disable-next-line id-length
export const recalculateWorkspaceCredentials = workspaceId =>
  composePromises([
    () => User.find({ workspace: workspaceId }),
    usersObj => flatMap(obj => obj.credentials || [], usersObj || []),
    removeDuplicates,
    credentials => Workspace.findByIdAndUpdate(workspaceId, { $set: { credentials } })
  ])();

export const removeMemberFromWorkspace = (id, workspaceId) =>
  composePromises([
    () => Workspace.findByIdAndUpdate(workspaceId, { $pull: { members: id } }),
    () => User.findByIdAndUpdate(id, { $unset: { workspace: 1 } }),
    () => recalculateWorkspaceCredentials(workspaceId)
  ])();

const deleteWorkspaceIfOnlyMember = (user, workspace) =>
  workspace.members.length === 1
    ? findEntityByIdAndUpdate(workspace, { isDeleted: true }, Workspace).then(() =>
        removeMemberFromWorkspace(user.id, workspace.id)
      )
    : Promise.reject(
        new RequestError({ code: 400, message: 'Owner cannot abandon the workspace', internalCode: '1167' })
      );

export const abandonWorkspaceFlow = (user, workspace) =>
  idsAreEqual(user.id, workspace.owner)
    ? deleteWorkspaceIfOnlyMember(user, workspace)
    : removeMemberFromWorkspace(user.id, workspace.id);

export const deleteWorkspaceFlow = workspace =>
  composePromises([
    // TODO: Send email to owner for restoring workspace
    // TODO: Send alert to members of workspace deletion (with pusher notifications?)
    () =>
      Promise.all([
        Workspace.findByIdAndUpdate(workspace.id, { isDeleted: true, credentials: [] }),
        User.updateMany({ workspace: workspace.id }, { $unset: { workspace: 1 } }),
        LegalCase.find({
          'credentials.id': { $in: workspace.credentials },
          deletedFromWorkspaces: { $nin: workspace.id }
        })
      ]),
    ([, , legalCases]) =>
      DeletedLegalCase.insertMany(
        legalCases.map(legalCase => ({
          legalCase: legalCase.id,
          workspace: workspace.id,
          credentials: legalCase.credentials
        }))
      )
  ])();

export const addCaseToWorkspace = (legalCaseId, user, session) =>
  composePromises([
    () => Workspace.findById(user.workspace, null, { session }),
    workspace =>
      workspace.importedCases.length + workspace.pendingCases.length >= workspace.maxCases &&
      Promise.reject(
        new RequestError({
          code: 400,
          message: 'Workspace has reached the maximum number of cases of current plan',
          internalCode: '1169'
        })
      ),
    () =>
      Workspace.findByIdAndUpdate(user.workspace, { $addToSet: { pendingCases: legalCaseId } }, { session })
  ])();

export const executeActionForEachWorkspace = action => () =>
  composePromises([
    () => Workspace.find({ isDeleted: false }),
    workspaces => Promise.allSettled(workspaces.map(action)),
    results => {
      logger.info('results of executeActionForEachWorkspace');
      results.forEach(({ status, reason }) =>
        logger.info(`${status}: ${inspect(reason, { showHidden: false, depth: null })}`)
      );
    }
  ])().catch(err => logger.error(err));

export const validateAssignment = (workspaceId, legalCaseId, user) => legalCase =>
  composePromises([
    () => Workspace.findById(workspaceId),
    workspace => validateEntity(legalCase, getAssignOrLeaveNoteFileValidations(legalCaseId, workspace, user))
  ])();
