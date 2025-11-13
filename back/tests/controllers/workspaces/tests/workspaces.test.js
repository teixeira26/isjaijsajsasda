/* eslint-disable max-lines */
import '../../../mocks/index.js';
import '../../../mocks/mailchimp.js';

import Workspace from '../../../../src/models/workspaces.js';
import User from '../../../../src/models/users.js';
import workspaceObj from '../../../mocks/workspace.js';
import userObj from '../../../mocks/user.js';
import credentialsObj from '../../../mocks/credentials.js';
import legalCasesObj from '../../../mocks/legalCases.js';
import { authRequest, generateToken } from '../../../helpers/request.js';
import { mapInvitations, mapMembers, mapWorkspace } from '../../../../src/mappers/workspace.js';
import { prepareTests } from '../../../helpers/tests.js';
import { ROLES } from '../../../../src/constants/users.js';
import { addUserToWorkspace, createWorkspace } from '../../../factories/workspaces.js';
import { convertDatesToString } from '../../../helpers/object.js';
import { createCredential } from '../../../factories/credential.js';
import { mapCredentials } from '../../../../src/mappers/credentials.js';
import { currentDate } from '../../../../src/utils/date/index.js';
import { createUser } from '../../../factories/users.js';
import Credential from '../../../../src/models/systemCredential.js';
import Assignment from '../../../../src/models/assignment.js';
import { createLegalCase } from '../../../factories/legalCases.js';
import LegalCase from '../../../../src/models/cases.js';

const { workspacePost: defaultWorkspace, workspace: defaultCreatedWorkspace } = workspaceObj;
const { user: lawyerUser, ownerUser } = userObj;
const { defaultCredential } = credentialsObj;
const { pjnCase } = legalCasesObj;

let token = '';
let ownerToken = '';

const generateNewTokens = async () => {
  token = await generateToken(lawyerUser.email, lawyerUser);
  ownerToken = await generateToken(ownerUser.email, ownerUser);
};

const findUser = email => () => User.findOne({ email });
const updateUser = email => updateObj => User.updateOne({ email }, updateObj);

const findLawyerUser = findUser(lawyerUser.email);
const findOwnerUser = findUser(ownerUser.email);
const updateLawyerUser = updateUser(lawyerUser.email);
const updateOwnerUser = updateUser(ownerUser.email);

describe('workspace controller', () => {
  prepareTests('ubuntuTestingWorkspacesDB', generateNewTokens, generateNewTokens);
  describe('create workspace', () => {
    describe('valid fields', () => {
      it('should create a workspace and assign it to user', async () => {
        const response = await authRequest(token, 'post', '/workspace', defaultWorkspace);
        const user = await findLawyerUser();
        const workspace = await Workspace.findById(user.workspace);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Workspace created successfully');
        expect(workspace.name).toBe(defaultWorkspace.workspaceName);
        expect(workspace.picture).toBe(defaultWorkspace.workspacePicture);
        expect(workspace.owner.toString()).toBe(user.id);
        expect(workspace.members[0].toString()).toBe(user.id);
        expect(workspace.members.length).toBe(1);
        expect(workspace.inviteIds.length).toBe(1);
        expect(
          Array.from([...workspace.inviteIds.map(({ email, role, uuid }) => ({ email, role, uuid }))])
        ).toEqual(
          defaultWorkspace.workspaceInvitees.map(({ email, role, inviteId }) => ({
            email,
            role,
            uuid: inviteId
          }))
        );
      });

      it('should make user an owner of a workspace', async () => {
        await authRequest(token, 'post', '/workspace', defaultWorkspace);
        const user = await findLawyerUser();

        expect(user.role.type).toBe(ROLES.OWNER);
      });
    });

    describe('missing or invalid fields', () => {
      it('should return 400 if workspaceName is missing', async () => {
        const response = await authRequest(token, 'post', '/workspace', {
          workspacePicture: defaultWorkspace.workspacePicture,
          workspaceInvitees: defaultWorkspace.workspaceInvitees
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0050');
        expect(response.body[0].message).toBe('workspace name must be present and should be a string');
      });

      it('should return 400 if workspaceName is not a string', async () => {
        const response = await authRequest(token, 'post', '/workspace', {
          workspaceName: 123,
          workspacePicture: defaultWorkspace.workspacePicture,
          workspaceInvitees: defaultWorkspace.workspaceInvitees
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0050');
        expect(response.body[0].message).toBe('workspace name must be present and should be a string');
      });

      it('should return 400 if workspacePicture is not a string', async () => {
        const response = await authRequest(token, 'post', '/workspace', {
          workspaceName: defaultWorkspace.workspaceName,
          workspacePicture: 123,
          workspaceInvitees: defaultWorkspace.workspaceInvitees
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0051');
        expect(response.body[0].message).toBe('workspace picture must be a string');
      });

      it('should return 400 if workspaceInvitees is not an array', async () => {
        const response = await authRequest(token, 'post', '/workspace', {
          workspaceName: defaultWorkspace.workspaceName,
          workspacePicture: defaultWorkspace.workspacePicture,
          workspaceInvitees: '123'
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0052');
        expect(response.body[0].message).toBe('workspace invitees must be an array');
      });

      it('should return 400 if workspaceInvitees is not an array of valid objects', async () => {
        const response = await authRequest(token, 'post', '/workspace', {
          workspaceName: defaultWorkspace.workspaceName,
          workspacePicture: defaultWorkspace.workspacePicture,
          workspaceInvitees: ['123']
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0053');
        expect(response.body[0].message).toBe(
          'workspace invitees must be an array of objects with email, role and inviteId'
        );
      });

      it('should return 400 if workspaceInvitees is not an array of valid objects with valid email', async () => {
        const response = await authRequest(token, 'post', '/workspace', {
          workspaceName: defaultWorkspace.workspaceName,
          workspacePicture: defaultWorkspace.workspacePicture,
          workspaceInvitees: [{ email: '123', role: '123', inviteId: '123' }]
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0053');
        expect(response.body[0].message).toBe(
          'workspace invitees must be an array of objects with email, role and inviteId'
        );
      });
    });
  });

  describe('get workspace', () => {
    it('should return mapped workspace', async () => {
      const workspace = await createWorkspace();
      await updateLawyerUser({ workspace: workspace.id });
      await authRequest(token, 'get', '/workspace');
      const response = await authRequest(token, 'get', '/workspace');

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual(convertDatesToString(mapWorkspace(workspace)));
    });
  });

  describe('get workspace by id', () => {
    describe('invalid requests', () => {
      it('should return 404 if workspace does not exist', async () => {
        const response = await authRequest(token, 'get', '/workspace/5e8b1e4d7e9d6a0017a5f0a1');

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1152');
        expect(response.body[0].message).toBe('The workspace with id 5e8b1e4d7e9d6a0017a5f0a1 was not found');
      });

      it('should return 400 if user is not a member of the workspace', async () => {
        const workspace = await createWorkspace(
          defaultCreatedWorkspace,
          new User({ email: 'different@test.com' })
        );
        const response = await authRequest(token, 'get', `/workspace/${workspace.id}`);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1153');
        expect(response.body[0].message).toBe("User is not a member of or can't see the workspace");
      });

      it('should return 400 if inviteId is expired', async () => {
        const workspace = await createWorkspace({
          ...defaultCreatedWorkspace,
          inviteIds: [{ ...defaultCreatedWorkspace.inviteIds[0], createdAt: new Date('2020-01-01') }]
        });
        const invitedUserToken = await generateToken(workspace.inviteIds[0].email);
        const response = await authRequest(invitedUserToken, 'get', `/workspace/${workspace.id}`);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1153');
        expect(response.body[0].message).toBe("User is not a member of or can't see the workspace");
      });
    });

    describe('valid requests', () => {
      it('should return mapped workspace if user belongs to workspace', async () => {
        const user = await findLawyerUser();
        const workspace = await createWorkspace(defaultCreatedWorkspace, user);
        const response = await authRequest(token, 'get', `/workspace/${workspace.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual(convertDatesToString(mapWorkspace(workspace)));
      });

      it('should return mapped workspace with inviteId if user was invited', async () => {
        const workspace = await createWorkspace();
        const invitedUserToken = await generateToken(workspace.inviteIds[0].email);
        const response = await authRequest(invitedUserToken, 'get', `/workspace/${workspace.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({
          ...convertDatesToString(mapWorkspace(workspace)),
          inviteId: convertDatesToString(workspace.inviteIds[0].toObject())
        });
      });
    });
  });

  describe('accept workspace invitation', () => {
    describe('valid requests', () => {
      it('should accept an invitation', async () => {
        const workspace = await createWorkspace();
        const invitedUserToken = await generateToken(workspace.inviteIds[0].email);
        const response = await authRequest(invitedUserToken, 'post', `/workspace/${workspace.id}/accept`);
        const updatedWorkspace = await Workspace.findById(workspace.id);
        const updatedUser = await User.findOne({ email: workspace.inviteIds[0].email });

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Invitation accepted successfully');
        expect(updatedWorkspace.members.length).toBe(2);
        expect(updatedWorkspace.members[1].toString()).toEqual(updatedUser.id.toString());
        expect(updatedUser.workspace.toString()).toEqual(workspace.id.toString());
      });
    });
    describe('invalid requests', () => {
      it('should return 404 if workspace does not exist', async () => {
        const response = await authRequest(token, 'post', '/workspace/5e8b1e4d7e9d6a0017a5f0a1/accept');

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1152');
        expect(response.body[0].message).toBe('The workspace with id 5e8b1e4d7e9d6a0017a5f0a1 was not found');
      });

      it('should return 400 if user is not a member of the workspace', async () => {
        const workspace = await createWorkspace(
          defaultCreatedWorkspace,
          new User({ email: 'different@test.com' })
        );
        const response = await authRequest(token, 'post', `/workspace/${workspace.id}/accept`);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1153');
        expect(response.body[0].message).toBe("User is not a member of or can't see the workspace");
      });

      it('should return 400 if inviteId is expired', async () => {
        const workspace = await createWorkspace({
          ...defaultCreatedWorkspace,
          inviteIds: [{ ...defaultCreatedWorkspace.inviteIds[0], createdAt: new Date('2020-01-01') }]
        });
        const invitedUserToken = await generateToken(workspace.inviteIds[0].email);
        const response = await authRequest(invitedUserToken, 'post', `/workspace/${workspace.id}/accept`);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1153');
        expect(response.body[0].message).toBe("User is not a member of or can't see the workspace");
      });
    });
  });

  describe('delete workspace invitation', () => {
    describe('valid request', () => {
      it('should delete an expired invitation', async () => {
        const workspace = await createWorkspace({
          ...defaultCreatedWorkspace,
          inviteIds: [{ ...defaultCreatedWorkspace.inviteIds[0], createdAt: new Date('2020-01-01') }]
        });
        const inviteIdToDelete = workspace.inviteIds[0].uuid;
        const response = await authRequest(
          token,
          'delete',
          `/workspace/${workspace.id}/invite/${inviteIdToDelete}`
        );
        const updatedWorkspace = await Workspace.findById(workspace.id);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Invitation deleted successfully');
        expect(updatedWorkspace.inviteIds.length).toBe(0);
      });
    });

    describe('invalid requests', () => {
      it('should return 404 if workspace does not exist', async () => {
        const response = await authRequest(
          token,
          'delete',
          '/workspace/5e8b1e4d7e9d6a0017a5f0a1/invite/5e8b1e4d7e9d6a0017a5f0a1'
        );

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1152');
        expect(response.body[0].message).toBe('The workspace with id 5e8b1e4d7e9d6a0017a5f0a1 was not found');
      });

      it('should not delete non expired invitations', async () => {
        const workspace = await createWorkspace();
        const inviteIdToDelete = workspace.inviteIds[0].uuid;
        const response = await authRequest(
          token,
          'delete',
          `/workspace/${workspace.id}/invite/${inviteIdToDelete}`
        );

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1156');
        expect(response.body[0].message).toBe('This invite id has not expired');
      });
    });
  });

  describe('get invite id of workspace', () => {
    it('gets invite id from workspace', async () => {
      const workspace = await createWorkspace();
      const inviteIdToGet = workspace.inviteIds[0].uuid;
      const response = await authRequest(token, 'get', `/workspace/${workspace.id}/invite/${inviteIdToGet}`);

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual(convertDatesToString(workspace.inviteIds[0].toObject()));
    });
  });

  describe('get credentials of workspace', () => {
    it('returns error if user does not have workspace', async () => {
      const response = await authRequest(token, 'get', '/workspace/credentials');

      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1099');
      expect(response.body[0].message).toBe('No workspace found for current user');
    });

    it('gets credentials from workspace', async () => {
      const user = await findLawyerUser();
      const credential = await createCredential();
      const workspace = await createWorkspace(
        { ...defaultCreatedWorkspace, credentials: [credential.id] },
        user
      );
      await updateLawyerUser({ $set: { workspace: workspace.id } });
      const response = await authRequest(token, 'get', '/workspace/credentials');

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual(mapCredentials([convertDatesToString(credential.toObject())]));
    });
  });

  describe('get members of workspace', () => {
    it('returns error if user does not have workspace', async () => {
      const response = await authRequest(token, 'get', '/workspace/members');

      expect(response.statusCode).toBe(400);
      expect(response.body[0].internal_code).toBe('1099');
      expect(response.body[0].message).toBe('No workspace found for current user');
    });

    it('gets members from workspace', async () => {
      const user = await findLawyerUser();
      const workspace = await createWorkspace(defaultCreatedWorkspace, user);
      await updateLawyerUser({ $set: { workspace: workspace.id } });
      const response = await authRequest(token, 'get', '/workspace/members');

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual(
        expect.arrayContaining(mapMembers([convertDatesToString(user.toObject())]))
      );
    });

    it('gets invitations from workspace', async () => {
      const workspace = await createWorkspace();
      await updateLawyerUser({ $set: { workspace: workspace.id } });
      const response = await authRequest(token, 'get', '/workspace/members');

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual(
        expect.arrayContaining(mapInvitations([convertDatesToString(workspace.inviteIds[0].toObject())]))
      );
    });
  });

  describe('invite to workspace', () => {
    describe('invalid requests', () => {
      it('should fail if user does not belong to workspace', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/invite');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });

      it('should fail if user is not owner or admin', async () => {
        const user = await findLawyerUser();
        const workspace = await createWorkspace(defaultCreatedWorkspace, user);
        await updateLawyerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(token, 'post', '/workspace/invite');

        expect(response.statusCode).toBe(403);
        expect(response.body[0].internal_code).toBe('2005');
        expect(response.body[0].message).toBe(`User '${user.email}' has not supported role`);
      });

      it('should fail if inviteIds is not array', async () => {
        const user = await findOwnerUser();
        const workspace = await createWorkspace(defaultCreatedWorkspace, user);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/invite', { inviteIds: 'test' });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0052');
        expect(response.body[0].message).toBe('workspace invitees must be an array');
      });

      it('should fail if inviting an already existing member of workspace', async () => {
        const user = await findOwnerUser();
        const workspace = await createWorkspace(defaultCreatedWorkspace, user);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/invite', {
          inviteIds: [{ email: user.email, inviteId: 'test', role: 'admin' }]
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1160');
        expect(response.body[0].message).toBe(
          'Some of the emails are already members of the workspace or are already invited'
        );
      });

      it('should fail if inviting an already invited user', async () => {
        const user = await findOwnerUser();
        const workspace = await createWorkspace(
          {
            ...defaultCreatedWorkspace,
            inviteIds: [
              { email: 'invited@invited.com', uuid: 'test', role: 'lawyer', createdAt: currentDate() }
            ]
          },
          user
        );
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/invite', {
          inviteIds: [{ email: 'invited@invited.com', inviteId: 'test', role: 'admin' }]
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1160');
        expect(response.body[0].message).toBe(
          'Some of the emails are already members of the workspace or are already invited'
        );
      });
    });
    describe('valid request', () => {
      it('should invite a user to a workspace', async () => {
        const user = await findOwnerUser();
        const workspace = await createWorkspace({ ...defaultCreatedWorkspace, inviteIds: [] }, user);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/invite', {
          inviteIds: [{ email: 'test@test.com', inviteId: 'test', role: 'admin' }]
        });

        const updatedWorkspace = await Workspace.findById(workspace.id);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Invitations sent successfully');
        expect(updatedWorkspace.inviteIds.length).toBe(1);
        expect(updatedWorkspace.inviteIds[0].email).toBe('test@test.com');
        expect(updatedWorkspace.inviteIds[0].uuid).toBe('test');
        expect(updatedWorkspace.inviteIds[0].role).toBe('admin');
      });

      it('should update existing expired invitations', async () => {
        const user = await findOwnerUser();
        const workspace = await createWorkspace(
          {
            ...defaultCreatedWorkspace,
            inviteIds: [
              { email: 'test@test.com', uuid: 'oldId', role: 'admin', createdAt: new Date(2020, 2, 2) }
            ]
          },
          user
        );
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/invite', {
          inviteIds: [{ email: 'test@test.com', inviteId: 'newId', role: 'admin' }]
        });

        const updatedWorkspace = await Workspace.findById(workspace.id);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Invitations sent successfully');
        expect(updatedWorkspace.inviteIds.length).toBe(1);
        expect(updatedWorkspace.inviteIds[0].uuid).toBe('newId');
      });
    });
  });

  describe('delete member from workspace', () => {
    describe('valid requests', () => {
      let userToDelete = null;
      let workspace = null;

      beforeEach(async () => {
        userToDelete = await createUser();
        workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        await Workspace.findByIdAndUpdate(workspace.id, { $addToSet: { members: userToDelete.id } });
        await User.findByIdAndUpdate(userToDelete.id, { $set: { workspace: workspace.id } });
      });

      it('should delete a member from a workspace', async () => {
        const oldWorkspace = await Workspace.findById(workspace.id);
        const response = await authRequest(ownerToken, 'delete', `/workspace/members/${userToDelete.id}`);

        const updatedWorkspace = await Workspace.findById(workspace.id);
        const updatedUser = await User.findById(userToDelete.id);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Member deleted successfully');
        expect(updatedWorkspace.members.length).toBe(oldWorkspace.members.length - 1);
        expect(updatedWorkspace.members.map(member => member.toString())).not.toContainEqual(
          userToDelete.id.toString()
        );
        expect(updatedUser.workspace).toBe(undefined);
      });

      it('should delete credential from workspace if the user deleted is the only one who has it', async () => {
        const credential = await createCredential(defaultCredential, userToDelete);
        await Workspace.findByIdAndUpdate(workspace.id, { $addToSet: { credentials: credential.id } });
        const response = await authRequest(ownerToken, 'delete', `/workspace/members/${userToDelete.id}`);

        const updatedWorkspace = await Workspace.findById(workspace.id);
        const updatedCredential = await Credential.findById(credential.id);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Member deleted successfully');
        expect(updatedWorkspace.credentials.length).toBe(0);
        expect(updatedCredential.lawyers[0].toString()).toBe(userToDelete.id.toString());
      });

      it('should not delete credential from workspace if another user has it', async () => {
        const credential = await createCredential(defaultCredential, userToDelete);
        await updateOwnerUser({ $addToSet: { credentials: credential.id } });
        await Workspace.findByIdAndUpdate(workspace.id, { $addToSet: { credentials: credential.id } });

        const response = await authRequest(ownerToken, 'delete', `/workspace/members/${userToDelete.id}`);

        const updatedWorkspace = await Workspace.findById(workspace.id);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Member deleted successfully');
        expect(updatedWorkspace.credentials.length).toBe(1);
        expect(updatedWorkspace.credentials[0].toString()).toBe(credential.id.toString());
      });
    });

    describe('invalid requests', () => {
      let userToDelete = null;
      let workspace = null;

      beforeEach(async () => {
        userToDelete = await createUser();
        workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        await Workspace.findByIdAndUpdate(workspace.id, { $addToSet: { members: userToDelete.id } });
        await User.findByIdAndUpdate(userToDelete.id, { $set: { workspace: workspace.id } });
      });

      it('should fail if user does not belong to a workspace', async () => {
        await updateOwnerUser({ $set: { workspace: null } });
        const response = await authRequest(ownerToken, 'delete', `/workspace/members/${userToDelete.id}`);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });

      it('should fail if user is not owner or admin', async () => {
        await updateLawyerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(token, 'delete', `/workspace/members/${userToDelete.id}`);
        const user = await findLawyerUser();

        expect(response.statusCode).toBe(403);
        expect(response.body[0].internal_code).toBe('2005');
        expect(response.body[0].message).toBe(`User '${user.email}' has not supported role`);
      });

      it('should fail if id is not valid', async () => {
        const response = await authRequest(ownerToken, 'delete', '/workspace/members/123');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1038');
        expect(response.body[0].message).toBe('Invalid id 123');
      });

      it('should fail if user does not exist', async () => {
        const response = await authRequest(
          ownerToken,
          'delete',
          '/workspace/members/41224d776a326fb40f000001'
        );

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1040');
        expect(response.body[0].message).toEqual('The user with id 41224d776a326fb40f000001 was not found');
      });

      it('should fail if user is not from same workspace', async () => {
        await User.findByIdAndUpdate(userToDelete.id, { $set: { workspace: null } });
        const response = await authRequest(ownerToken, 'delete', `/workspace/members/${userToDelete.id}`);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1163');
        expect(response.body[0].message).toEqual('User is not a member of the workspace');
      });

      it('should fail if trying to delete themselves', async () => {
        await updateOwnerUser({ $set: { 'role.type': ROLES.ADMIN } });
        const admin = await findOwnerUser();
        const response = await authRequest(ownerToken, 'delete', `/workspace/members/${admin.id}`);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1164');
        expect(response.body[0].message).toEqual('User cannot delete themselves from the workspace');
      });

      it('should fail if trying to delete owner', async () => {
        await updateOwnerUser({ $set: { 'role.type': ROLES.ADMIN } });
        const adminToken = ownerToken;
        const newOwner = await addUserToWorkspace(workspace.id, ROLES.OWNER);
        const response = await authRequest(adminToken, 'delete', `/workspace/members/${newOwner.id}`);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1165');
        expect(response.body[0].message).toEqual('User cannot delete the owner of the workspace');
      });
    });
  });

  describe('abandon workspace', () => {
    describe('valid requests', () => {
      it('should delete workspace if user is owner and is the only member', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/abandon');

        const updatedWorkspace = await Workspace.findById(workspace.id);
        const updatedUser = await findOwnerUser();

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Workspace abandoned successfully');
        expect(updatedWorkspace.members.length).toBe(0);
        expect(updatedWorkspace.credentials.length).toBe(0);
        expect(updatedWorkspace.isDeleted).toBe(true);
        expect(updatedUser.workspace).toBe(undefined);
      });

      it('should remove user from workspace if user is not owner', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        await updateLawyerUser({ $set: { workspace: workspace.id } });
        const user = await findLawyerUser();
        const owner = await findOwnerUser();
        await Workspace.findByIdAndUpdate(workspace.id, { $addToSet: { members: user.id } });
        const response = await authRequest(token, 'post', '/workspace/abandon');

        const updatedWorkspace = await Workspace.findById(workspace.id);
        const updatedUser = await findLawyerUser();

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Workspace abandoned successfully');
        expect(updatedWorkspace.members.length).toBe(1);
        expect(updatedWorkspace.members[0].toString()).toBe(owner.id.toString());
        expect(updatedUser.workspace).toBe(undefined);
      });
    });

    describe('invalid requests', () => {
      it('should fail if user does not belong to a workspace', async () => {
        await updateOwnerUser({ $set: { workspace: null } });
        const response = await authRequest(ownerToken, 'post', '/workspace/abandon');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });

      it('should fail if user is owner and is not the only member', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        await updateLawyerUser({ $set: { workspace: workspace.id } });
        const user = await findLawyerUser();
        await Workspace.findByIdAndUpdate(workspace.id, { $addToSet: { members: user.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/abandon');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1167');
        expect(response.body[0].message).toBe('Owner cannot abandon the workspace');
      });
    });
  });

  describe('edit workspace', () => {
    describe('valid requests', () => {
      it('should update name and picture of workspace', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'put', '/workspace', {
          name: 'new name',
          picture: 'newpicture.jpg'
        });

        const updatedWorkspace = await Workspace.findById(workspace.id);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Workspace updated successfully');
        expect(updatedWorkspace.name).toBe('new name');
        expect(updatedWorkspace.picture).toBe('newpicture.jpg');
      });
    });

    describe('invalid requests', () => {
      it('should fail if user does not belong to a workspace', async () => {
        await updateOwnerUser({ $set: { workspace: null } });
        const response = await authRequest(ownerToken, 'put', '/workspace');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });

      it('should fail if user is not owner or admin', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, lawyerUser);
        await updateLawyerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(token, 'put', '/workspace');

        expect(response.statusCode).toBe(403);
        expect(response.body[0].internal_code).toBe('2005');
        expect(response.body[0].message).toBe(`User '${lawyerUser.email}' has not supported role`);
      });

      it('should fail if name is not provided', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'put', '/workspace', { name: '', picture: 'asd.jpg' });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0050');
        expect(response.body[0].message).toBe('workspace name must be present and should be a string');
      });

      it('should fail if name is not a string', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'put', '/workspace', {
          name: 123,
          picture: 'asd.jpg'
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0050');
        expect(response.body[0].message).toBe('workspace name must be present and should be a string');
      });

      it('should fail if picture is not a string', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'put', '/workspace', {
          name: 'asd',
          picture: 123
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0051');
        expect(response.body[0].message).toBe('workspace picture must be a string');
      });

      it('should fail if picture is not present', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'put', '/workspace', { name: 'asd' });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0051');
        expect(response.body[0].message).toBe('workspace picture must be a string');
      });
    });
  });

  describe('delete workspace', () => {
    describe('valid requests', () => {
      it('should delete workspace and associated credentials but not members', async () => {
        const credential = await createCredential();
        const workspace = await createWorkspace(
          { ...defaultCreatedWorkspace, credentials: [credential.id] },
          ownerUser
        );
        await updateOwnerUser({ $set: { workspace: workspace.id } });
        const response = await authRequest(ownerToken, 'delete', '/workspace');

        const updatedWorkspace = await Workspace.findById(workspace.id);
        const updatedOwner = await findOwnerUser();

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Workspace deleted successfully');
        expect(updatedWorkspace.isDeleted).toBe(true);
        expect(updatedWorkspace.members.length).toBe(1);
        expect(updatedWorkspace.credentials.length).toBe(0);
        expect(updatedOwner.workspace).toBe(undefined);
      });
    });

    describe('invalid requests', () => {
      it('should fail if user does not belong to a workspace', async () => {
        await updateOwnerUser({ $set: { workspace: null } });
        const response = await authRequest(ownerToken, 'delete', '/workspace');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });

      it('should fail if user is not owner', async () => {
        const workspace = await createWorkspace(defaultCreatedWorkspace, lawyerUser);
        await updateLawyerUser({ $set: { workspace: workspace.id, 'role.type': ROLES.ADMIN } });
        const response = await authRequest(token, 'delete', '/workspace');

        expect(response.statusCode).toBe(403);
        expect(response.body[0].internal_code).toBe('2005');
        expect(response.body[0].message).toBe(`User '${lawyerUser.email}' has not supported role`);
      });
    });
  });

  describe('assign user to legal case', () => {
    let legalCase = {};
    let userToAssign = {};
    let payload = {};
    beforeEach(async () => {
      const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
      await updateOwnerUser({ $set: { workspace: workspace.id } });
      await updateLawyerUser({ $set: { workspace: workspace.id } });
      userToAssign = await findLawyerUser();
      legalCase = await createLegalCase(pjnCase, lawyerUser);
      await Workspace.findByIdAndUpdate(workspace.id, {
        $addToSet: { members: userToAssign.id, importedCases: legalCase.id }
      });
      await Assignment.create({ legalCase: legalCase.id, workspace: workspace.id });
      payload = { legalCaseId: legalCase.id, assigneeId: userToAssign.id };
    });

    describe('valid request', () => {
      it('should return ok', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/assign', payload);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Assignee added successfully');
      });

      it('should assign user if it has credential associated to legal case', async () => {
        const user = await findLawyerUser();
        const credential = await createCredential(defaultCredential, user);
        await updateLawyerUser({ $set: { credentials: [credential.id] } });
        await LegalCase.findByIdAndUpdate(legalCase.id, {
          $addToSet: { credentials: { id: credential.id } }
        });
        await Workspace.findByIdAndUpdate(user.workspace, { $addToSet: { credentials: credential.id } });
        const owner = await findOwnerUser();
        const response = await authRequest(token, 'post', '/workspace/assign', {
          ...payload,
          assigneeId: owner.id
        });

        const updatedAssignment = await Assignment.findOne({});

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Assignee added successfully');
        expect(updatedAssignment.assignees[0].toString()).toBe(owner.id.toString());
      });

      it('should assign user to legalCase', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/assign', payload);

        const updatedAssignment = await Assignment.findOne({});

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Assignee added successfully');
        expect(updatedAssignment.assignees[0].toString()).toBe(userToAssign.id.toString());
      });
    });

    describe('invalid request', () => {
      it('should fail if user does not belong to a workspace', async () => {
        await updateOwnerUser({ $set: { workspace: null } });
        const response = await authRequest(ownerToken, 'post', '/workspace/assign', payload);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });

      it('should fail if user is not owner or admin and has no credential associated', async () => {
        await updateLawyerUser({ $set: { 'role.type': ROLES.LAWYER, credentials: [] } });
        const response = await authRequest(token, 'post', '/workspace/assign', payload);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1175');
        expect(response.body[0].message).toBe(`User cannot assign users to legalCase ${legalCase.id}`);
      });

      it('should fail if legalCaseId is missing', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/assign', {
          assigneeId: userToAssign.id
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0055');
        expect(response.body[0].message).toBe('legalCaseId must be present and should be a string');
      });

      it('should fail if assigneeId is missing', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/assign', {
          legalCaseId: legalCase.id
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0056');
        expect(response.body[0].message).toBe('assigneeId must be present and should be a string');
      });

      it('should fail if legal case does not exist', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/assign', {
          legalCaseId: '5e1a1b2cfc13ae000c000000',
          assigneeId: userToAssign.id
        });

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1042');
        expect(response.body[0].message).toBe('The legalCase with id 5e1a1b2cfc13ae000c000000 was not found');
      });

      it('should fail if legal case does not belong to imported cases of workspace', async () => {
        await Workspace.updateOne({}, { $pull: { importedCases: legalCase.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/assign', payload);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1173');
        expect(response.body[0].message).toBe(
          `File with id ${legalCase.id} is not imported in current workspace`
        );
      });
    });
  });

  describe('unassign user from legal case', () => {
    let legalCase = {};
    let userToUnassign = {};
    let payload = {};

    beforeEach(async () => {
      const workspace = await createWorkspace(defaultCreatedWorkspace, ownerUser);
      await updateOwnerUser({ $set: { workspace: workspace.id } });
      await updateLawyerUser({ $set: { workspace: workspace.id } });
      userToUnassign = await findLawyerUser();
      legalCase = await createLegalCase(pjnCase, lawyerUser);
      await Workspace.findByIdAndUpdate(workspace.id, {
        $addToSet: { members: userToUnassign.id, importedCases: legalCase.id }
      });
      await Assignment.create({
        legalCase: legalCase.id,
        workspace: workspace.id,
        assignees: [userToUnassign.id]
      });
      payload = { legalCaseId: legalCase.id, assigneeId: userToUnassign.id };
    });

    describe('valid request', () => {
      it('should return ok', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/unassign', payload);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Assignee removed successfully');
      });

      it('should unassign user if it has credential associated to legal case', async () => {
        const user = await findLawyerUser();
        const credential = await createCredential(defaultCredential, user);
        await updateLawyerUser({ $set: { credentials: [credential.id] } });
        await LegalCase.findByIdAndUpdate(legalCase.id, {
          $addToSet: { credentials: { id: credential.id } }
        });
        await Workspace.findByIdAndUpdate(user.workspace, { $addToSet: { credentials: credential.id } });
        const owner = await findOwnerUser();
        await Assignment.updateOne({}, { $set: { assignees: [owner.id] } });
        const response = await authRequest(token, 'post', '/workspace/unassign', {
          ...payload,
          assigneeId: owner.id
        });

        const updatedAssignment = await Assignment.findOne({});

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Assignee removed successfully');
        expect(updatedAssignment.assignees.length).toBe(0);
      });

      it('should unassign user from legalCase', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/unassign', payload);

        const updatedAssignment = await Assignment.findOne({});

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Assignee removed successfully');
        expect(updatedAssignment.assignees.length).toBe(0);
      });
    });

    describe('invalid request', () => {
      it('should fail if user does not belong to a workspace', async () => {
        await updateOwnerUser({ $set: { workspace: null } });
        const response = await authRequest(ownerToken, 'post', '/workspace/unassign', payload);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });

      it('should fail if user is not owner or admin and has no credential associated', async () => {
        await updateLawyerUser({ $set: { 'role.type': ROLES.LAWYER, credentials: [] } });
        const response = await authRequest(token, 'post', '/workspace/unassign', payload);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1175');
        expect(response.body[0].message).toBe(`User cannot assign users to legalCase ${legalCase.id}`);
      });

      it('should fail if legalCaseId is missing', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/unassign', {
          assigneeId: userToUnassign.id
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0055');
        expect(response.body[0].message).toBe('legalCaseId must be present and should be a string');
      });

      it('should fail if assigneeId is missing', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/unassign', {
          legalCaseId: legalCase.id
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0056');
        expect(response.body[0].message).toBe('assigneeId must be present and should be a string');
      });

      it('should fail if legal case does not exist', async () => {
        const response = await authRequest(ownerToken, 'post', '/workspace/unassign', {
          legalCaseId: '5e1a1b2cfc13ae000c000000',
          assigneeId: userToUnassign.id
        });

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1042');
        expect(response.body[0].message).toBe('The legalCase with id 5e1a1b2cfc13ae000c000000 was not found');
      });

      it('should fail if legal case does not belong to imported cases of workspace', async () => {
        await Workspace.updateOne({}, { $pull: { importedCases: legalCase.id } });
        const response = await authRequest(ownerToken, 'post', '/workspace/unassign', payload);

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1173');
        expect(response.body[0].message).toBe(
          `File with id ${legalCase.id} is not imported in current workspace`
        );
      });
    });
  });
});
