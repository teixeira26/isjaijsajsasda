/* eslint-disable max-lines */
import '../../../mocks/pusher.js';
import '../../../mocks/index.js';
import '../../../mocks/mailchimp.js';

import User from '../../../../src/models/users.js';
import workspaceObj from '../../../mocks/workspace.js';
import userObj from '../../../mocks/user.js';
import { authRequest, generateToken } from '../../../helpers/request.js';
import { createWorkspace } from '../../../factories/workspaces.js';
import { prepareTests } from '../../../helpers/tests.js';
import { createTask } from '../../../factories/tasks.js';
import { createLegalCase } from '../../../factories/legalCases.js';
import { createOtherUser, createUser } from '../../../factories/users.js';
import taskObj from '../../../mocks/tasks.js';
import { ROLES } from '../../../../src/constants/users.js';
import Task from '../../../../src/models/tasks.js';

const { workspace: defaultWorkspace } = workspaceObj;
const { user } = userObj;
const { task } = taskObj;

let token = '';
let workspace = null;

const generateNewTokens = async () => {
  token = await generateToken();
  const savedUser = await User.findOne({ email: user.email });
  workspace = await createWorkspace(defaultWorkspace, savedUser);
  await User.updateMany({ email: user.email }, { $set: { workspace: workspace.id } });
};

describe('tasks controller', () => {
  prepareTests('ubuntuTestingTasksDB', generateNewTokens, generateNewTokens);
  describe('get tasks', () => {
    describe('invalid requests', () => {
      it('should fail if user does not belong to workspace', async () => {
        await User.updateOne({ email: user.email }, { $set: { workspace: null } });
        const response = await authRequest(token, 'get', '/tasks/60c5b5b0b0c5b5001b8b8b5c');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });
    });

    describe('valid requests', () => {
      it('should return empty when no tasks', async () => {
        const anUser = await User.findOne({ email: user.email });
        const legalCase = await createLegalCase(undefined, anUser);
        const response = await authRequest(token, 'get', `/tasks/${legalCase.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.length).toBe(0);
      });
      it('should return tasks', async () => {
        const anUser = await User.findOne({ email: user.email });
        const legalCase = await createLegalCase(undefined, anUser);
        const anotherUser = await createUser();
        const taskInDB = await createTask(user, workspace, legalCase, {
          ...task,
          assignees: [anotherUser.id]
        });
        const response = await authRequest(token, 'get', `/tasks/${legalCase.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.length).toBe(1);
        expect(response.body[0].id.toString()).toBe(taskInDB.id.toString());
        expect(response.body[0].title).toBe(task.title);
        expect(response.body[0].description).toBe(task.description);
        expect(response.body[0].taskType).toBe(task.taskType);
        expect(response.body[0].files.length).toBe(0);
      });
    });
  });

  describe('create task', () => {
    describe('valid requests', () => {
      it('should return ok and created', async () => {
        const legalCase = await createLegalCase(undefined, user);
        const response = await authRequest(token, 'post', '/tasks', {
          ...task,
          legalCase: legalCase.id
        });

        expect(response.statusCode).toBe(201);
        expect(response.body.message).toBe('Task created successfully');
      });

      it('should create task associated to both legalcase and workspace of user', async () => {
        const legalCase = await createLegalCase(undefined, user);
        await authRequest(token, 'post', '/tasks', {
          ...task,
          legalCase: legalCase.id
        });

        const tasks = await Task.find({ legalCase: legalCase.id, workspace: workspace.id });
        expect(tasks.length).toBe(1);
        expect(tasks[0].title).toBe(task.title);
        expect(tasks[0].description).toBe(task.description);
        expect(tasks[0].taskType).toBe(task.taskType);
        expect(tasks[0].status).toBe(task.status);
      });
    });

    describe('invalid requests', () => {
      it('should fail if user does not belong to workspace', async () => {
        await User.findOneAndUpdate({ email: user.email }, { $set: { workspace: null } });
        const response = await authRequest(token, 'post', '/tasks', {
          ...task,
          legalCase: '60c5b5b0b0c5b5001b8b8b5c'
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });

      it('should fail if legal case does not exist', async () => {
        const response = await authRequest(token, 'post', '/tasks', {
          ...task,
          legalCase: '60c5b5b0b0c5b5001b8b8b5c'
        });

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1069');
        expect(response.body[0].message).toBe('The legalCase with id 60c5b5b0b0c5b5001b8b8b5c was not found');
      });

      it('should fail if body is not valid', async () => {
        const legalCase = await createLegalCase(undefined, user);
        const response = await authRequest(token, 'post', '/tasks', {
          ...task,
          legalCase: legalCase.id,
          randomAttr: 'random'
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1047');
        expect(response.body[0].message).toBe('There are invalid fields in body');
      });

      it('should fail if title is not present', async () => {
        const legalCase = await createLegalCase(undefined, user);
        const response = await authRequest(token, 'post', '/tasks', {
          ...task,
          legalCase: legalCase.id,
          title: ''
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1067');
        expect(response.body[0].message).toBe('Title is required in task');
      });

      it('should validate files structure', async () => {
        const legalCase = await createLegalCase(undefined, user);
        const response = await authRequest(token, 'post', '/tasks', {
          ...task,
          legalCase: legalCase.id,
          files: ['not', 'valid', 'objects']
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1070');
        expect(response.body[0].message).toBe('There are invalid files in body');
      });

      it('should fail if user does not have access to legal case', async () => {
        const otherUser = await createOtherUser();
        const legalCase = await createLegalCase(undefined, otherUser);
        await User.findOneAndUpdate({ email: user.email }, { $set: { 'role.type': ROLES.LAWYER } });
        const response = await authRequest(token, 'post', '/tasks', {
          ...task,
          legalCase: legalCase.id
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1048');
        expect(response.body[0].message).toBe('User does not have access to this case');
      });
    });
  });

  describe('update task', () => {
    describe('valid requests', () => {
      it('should update task', async () => {
        const newTask = await createTask(user);
        const response = await authRequest(token, 'put', `/tasks/${newTask.id}`, {
          title: 'new title',
          description: 'new description'
        });

        const taskInDB = await Task.findOne({});

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Task updated successfully');
        expect(taskInDB.title).toBe('new title');
        expect(taskInDB.description).toBe('new description');
      });
    });

    describe('invalid requests', () => {
      it('should fail if task does not exist', async () => {
        const response = await authRequest(token, 'put', '/tasks/60c5b5b0b0c5b5001b8b8b5c', task);

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1068');
        expect(response.body[0].message).toBe('The task with id 60c5b5b0b0c5b5001b8b8b5c was not found');
      });

      it('should fail if body is not valid', async () => {
        const newTask = await createTask(user);
        const response = await authRequest(token, 'put', `/tasks/${newTask.id}`, {
          ...task,
          randomAttr: 'random'
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1047');
        expect(response.body[0].message).toBe('There are invalid fields in body');
      });

      it('should validate files structure', async () => {
        const newTask = await createTask(user);
        const response = await authRequest(token, 'put', `/tasks/${newTask.id}`, {
          ...task,
          files: ['not', 'valid', 'objects']
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1070');
        expect(response.body[0].message).toBe('There are invalid files in body');
      });

      it('should fail if user does not have access to legal case', async () => {
        const otherUser = await createOtherUser();
        const newTask = await createTask(otherUser);
        await User.findOneAndUpdate({ email: user.email }, { $set: { 'role.type': ROLES.LAWYER } });
        const response = await authRequest(token, 'put', `/tasks/${newTask.id}`, {
          ...task
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1048');
        expect(response.body[0].message).toBe('User does not have access to this case');
      });
    });
  });

  describe('delete task', () => {
    describe('valid requests', () => {
      it('should delete task', async () => {
        const newTask = await createTask(user);
        const response = await authRequest(token, 'delete', `/tasks/${newTask.id}`);

        const totalTasks = await Task.countDocuments();

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Task deleted successfully');
        expect(totalTasks).toBe(0);
      });
    });

    describe('invalid requests', () => {
      it('should fail if task does not exist', async () => {
        const response = await authRequest(token, 'delete', '/tasks/60c5b5b0b0c5b5001b8b8b5c', task);

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1068');
        expect(response.body[0].message).toBe('The task with id 60c5b5b0b0c5b5001b8b8b5c was not found');
      });

      it('should fail if user does not have access to legal case', async () => {
        const otherUser = await createOtherUser();
        const newTask = await createTask(otherUser);
        await User.findOneAndUpdate({ email: user.email }, { $set: { 'role.type': ROLES.LAWYER } });
        const response = await authRequest(token, 'delete', `/tasks/${newTask.id}`, {
          ...task
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1048');
        expect(response.body[0].message).toBe('User does not have access to this case');
      });
    });
  });

  describe('get all tasks from workspace', () => {
    describe('invalid requests', () => {
      it('should fail if user does not belong to workspace', async () => {
        await User.updateOne({ email: user.email }, { $set: { workspace: null } });
        const response = await authRequest(token, 'get', '/tasks');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1099');
        expect(response.body[0].message).toBe('No workspace found for current user');
      });
    });
    describe('valid requests', () => {
      it('should return empty array when workspace has no tasks', async () => {
        const response = await authRequest(token, 'get', '/tasks');

        expect(response.statusCode).toBe(200);
        expect(response.body.length).toBe(0);
      });
      it('should get all tasks from workspace', async () => {
        const anUser = await User.findOne({ email: user.email });
        const legalCase = await createLegalCase(undefined, anUser);
        const anotherUser = await createUser();
        const taskInDB = await createTask(user, workspace, legalCase, {
          ...task,
          assignees: [anotherUser.id],
          caseAssignees: [anotherUser.id, anUser.id]
        });
        const response = await authRequest(token, 'get', '/tasks');

        expect(response.statusCode).toBe(200);
        expect(response.body.length).toBe(1);
        expect(response.body[0].id.toString()).toBe(taskInDB.id.toString());
        expect(response.body[0].title).toBe(task.title);
        expect(response.body[0].description).toBe(task.description);
        expect(response.body[0].taskType).toBe(task.taskType);
        expect(response.body[0].files.length).toBe(0);
      });
    });
  });

  describe('export tasks from user', () => {
    it('should return ical file with tasks as events', async () => {
      const anUser = await User.findOne({ email: user.email });
      const legalCase = await createLegalCase(undefined, anUser);
      const anotherUser = await createUser();
      await createTask(user, workspace, legalCase, {
        ...task,
        assignees: [anotherUser.id],
        caseAssignees: [anotherUser.id, anUser.id]
      });
      const response = await authRequest(token, 'get', `/tasks/users/${anUser.id}/export.ics`);
      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toBe('text/calendar; charset=utf-8');
      expect(response.headers['content-disposition']).toBe(`attachment; filename="${anUser.id}.ics"`);
      expect(response.text).toContain('BEGIN:VEVENT');
      expect(response.text).toContain('END:VEVENT');
      expect(response.text).toContain(`SUMMARY:Audiencia - ${task.title}`);
    });
  });
});
