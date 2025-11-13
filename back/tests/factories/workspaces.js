import Workspace from '../../src/models/workspaces.js';
import workspaceObj from '../mocks/workspace.js';
import userObj from '../mocks/user.js';
import User from '../../src/models/users.js';

import { createMany } from './helpers.js';

const { workspace: defaultWorkspace } = workspaceObj;
const { user: defaultUser } = userObj;

export const createWorkspace = async (workspace = defaultWorkspace, owner = defaultUser) => {
  const existingUser = (await User.findOne({ email: owner.email })) || (await new User(owner).save());
  return new Workspace({ ...workspace, owner: existingUser.id, members: [existingUser.id] }).save();
};

export const associateUserToWorkspace = async (user = defaultUser, workspace) => {
  const aWorkspace = workspace || (await createWorkspace(defaultWorkspace, user));
  await User.findOneAndUpdate({ email: user.email }, { $set: { workspace: aWorkspace.id } });
  return aWorkspace;
};

export const associateOtherUserToWorkspace = async (otherUser = defaultUser) => {
  const workspace = await associateUserToWorkspace(otherUser);
  await associateUserToWorkspace(defaultUser, workspace);
  return workspace;
};

export const createManyWorkspaces = createMany(Workspace, defaultWorkspace);

export const addUserToWorkspace = async (workspaceId, role) => {
  const user = await new User({ ...defaultUser, 'role.type': role }).save();
  const workspace = await Workspace.findById(workspaceId);
  await User.findByIdAndUpdate(user.id, { $set: { workspace: workspace.id } });
  await Workspace.findByIdAndUpdate(workspace.id, { $addToSet: { members: user.id } });
  return User.findById(user.id);
};
