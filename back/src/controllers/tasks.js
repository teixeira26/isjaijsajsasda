import { cannotGetTask } from '../errors.js';

import { buildQuery } from '#helpers/mongo.js';
import { catchRequest, endRequest, endRequestWithFile } from '#helpers/request.js';
import { mapTask } from '#mappers/tasks.js';
import Task from '#models/tasks.js';
import { composePromises } from '#utils/promises.js';
import { validateEntity } from '#validations/entities.js';
import {
  getCreateTaskValidations,
  getDeleteTaskValidations,
  getTaskExistenceValidations,
  getUpdateTaskValidations
} from '#validations/tasks.js';
import LegalCase from '#models/cases.js';
import {
  exportTasks,
  getTasksFromUserWorkspace,
  scheduleTaskReminder,
  sendTaskAssignmentEmails,
  sendTasksUpdatedPusherEvent,
  updateTaskAndReminder
} from '#interactors/tasks.js';

export const getTasks = ({ query, params: { id }, user: { workspace } }, res) =>
  composePromises([
    () =>
      buildQuery({
        Model: Task,
        query,
        initialFilter: { legalCase: id, workspace },
        initialSort: {}
      }).populate([
        'legalCase',
        'legalAction',
        { path: 'assignees', select: 'name surname picture' },
        { path: 'caseAssignees', select: 'name surname picture' }
      ]),
    records => Promise.all(records.map(mapTask)),
    mappedRecords =>
      endRequest({
        response: mappedRecords,
        code: 200,
        res
      })
  ])().catch(() => catchRequest({ err: cannotGetTask(id, '1074'), res }));

export const createTask = ({ body: { legalCase, ...restBody }, user }, res) =>
  composePromises([
    () => (legalCase ? LegalCase.findById(legalCase) : Promise.resolve()),
    aCase =>
      legalCase
        ? validateEntity(aCase, getCreateTaskValidations(restBody, legalCase, user))
        : Promise.resolve(),
    () => Task.create({ ...restBody, legalCase, workspace: user.workspace }),
    aTask => sendTaskAssignmentEmails(aTask, user, restBody.assignees, true),
    scheduleTaskReminder,
    () => legalCase && sendTasksUpdatedPusherEvent(user.workspace, legalCase),
    () =>
      endRequest({
        response: { message: 'Task created successfully' },
        code: 201,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      message: 'Error creating task',
      internalCode: '1071',
      res
    })
  );

export const updateTask = ({ body, params: { id }, user }, res) =>
  composePromises([
    () => Task.findById(id),
    aTask => validateEntity(aTask, [getTaskExistenceValidations(id)]),
    aTask =>
      aTask?.legalCase
        ? validateEntity(aTask, getUpdateTaskValidations(body, aTask?.legalCase, user))
        : Promise.resolve(aTask),
    updateTaskAndReminder(body, user),
    () =>
      endRequest({
        response: { message: 'Task updated successfully' },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      message: 'Error updating task',
      internalCode: '1072',
      res
    })
  );

export const deleteTask = ({ params: { id }, user }, res) =>
  composePromises([
    () => Task.findById(id),
    aTask => validateEntity(aTask, [getTaskExistenceValidations(id)]),
    aTask => validateEntity(aTask, getDeleteTaskValidations(aTask?.legalCase, user)),
    aTask => sendTasksUpdatedPusherEvent(user.workspace, aTask.legalCase),
    () => Task.findByIdAndDelete(id),
    () => endRequest({ response: { message: 'Task deleted successfully' }, code: 200, res })
  ])().catch(err => catchRequest({ err, message: 'Error deleting task', internalCode: '1073', res }));

export const getAllTasks = ({ query, user }, res) =>
  composePromises([
    () => getTasksFromUserWorkspace(query, user),
    records => Promise.all(records.map(mapTask)),
    mappedRecords =>
      endRequest({
        response: mappedRecords,
        code: 200,
        res
      })
  ])();

export const exportUserTasks = ({ query, params: { userId } }, res) =>
  composePromises([
    () => exportTasks(userId, query),
    ({ path, filename }) =>
      endRequestWithFile({
        res,
        headers: {
          'Content-Type': 'text/calendar'
        },
        path,
        filename
      })
  ])().catch(err => catchRequest({ err, message: 'Error exporting tasks', internalCode: '1074', res }));
