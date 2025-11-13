import { addDays, isBefore } from '@Zerf-dev/utils';

import { invalidKeys } from '../errors.js';

import { getEntityExistenceValidation } from './entities.js';

import { currentDate } from '#utils/date/index.js';
import { composePromises } from '#utils/promises.js';
import User from '#models/users.js';
import { idsAreEqual } from '#utils/mongoose.js';
import { ROLES } from '#constants/users.js';

export const inviteIdHasNotExpired = inviteId => isBefore(currentDate(), addDays(inviteId.createdAt, 1));

const getCanSeeWorkspaceValidation = (workspace, user) => ({
  check: () =>
    Promise.resolve(
      workspace &&
        (workspace.members.includes(user.id) ||
          workspace.inviteIds.some(
            ({ email, createdAt }) => email === user.email && inviteIdHasNotExpired({ createdAt })
          ))
    ),
  err: () => invalidKeys("User is not a member of or can't see the workspace", '1153')
});

const isExpiredInviteIdValidation = (workspace, inviteId) => ({
  check: () =>
    Promise.resolve(
      workspace &&
        workspace.inviteIds.some(
          ({ uuid, createdAt }) => uuid === inviteId && !inviteIdHasNotExpired({ createdAt })
        )
    ),
  err: () => invalidKeys('This invite id has not expired', '1156')
});

const emailsOfNonExpiredInvitations = workspace =>
  workspace?.inviteIds?.filter(inviteId => inviteIdHasNotExpired(inviteId))?.map(inviteId => inviteId.email);

export const getInvitationValidations = invitations => [
  {
    check: workspace =>
      composePromises([
        () =>
          Promise.all(workspace?.members?.map(memberId => User.findById(memberId, 'email'))).then(members => [
            ...members.map(member => member.email),
            ...emailsOfNonExpiredInvitations(workspace)
          ]),
        members => !invitations.some(invitation => members.includes(invitation.email))
      ])(),
    err: () =>
      invalidKeys('Some of the emails are already members of the workspace or are already invited', '1160')
  }
];

export const getWorkspaceGetValidations = (workspace, workspaceId, user) => [
  getEntityExistenceValidation('workspace', '1152')(workspaceId),
  getCanSeeWorkspaceValidation(workspace, user)
];

// eslint-disable-next-line id-length
export const getWorkspaceInviteDeleteValidations = (workspace, id, inviteId) => [
  getEntityExistenceValidation('workspace', '1152')(id),
  isExpiredInviteIdValidation(workspace, inviteId)
];

// eslint-disable-next-line id-length
export const getDeleteUserFromWorkspaceValidations = (id, adminUser) => [
  getEntityExistenceValidation('user', '1040')(id),
  {
    check: user => Promise.resolve(idsAreEqual(user?.workspace, adminUser?.workspace)),
    err: () => invalidKeys('User is not a member of the workspace', '1163')
  },
  {
    check: user => Promise.resolve(!idsAreEqual(user?.id, adminUser?.id)),
    err: () => invalidKeys('User cannot delete themselves from the workspace', '1164')
  },
  {
    check: user => Promise.resolve(user?.role?.type !== ROLES.OWNER),
    err: () => invalidKeys('User cannot delete the owner of the workspace', '1165')
  }
];
