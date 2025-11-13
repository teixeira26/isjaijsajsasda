import Task from '../../src/models/tasks.js';
import taskObj from '../mocks/tasks.js';

import { createLegalCase } from './legalCases.js';
import { createWorkspace } from './workspaces.js';

const { task: defaultTask } = taskObj;

export const createTask = async (user, workspace, legalCase, task = defaultTask) => {
  const defaultWorkspace = workspace || (await createWorkspace());
  const defaultLegalCase = legalCase || (await createLegalCase(undefined, user));
  return Task.create({ ...task, legalCase: defaultLegalCase.id, workspace: defaultWorkspace.id });
};
