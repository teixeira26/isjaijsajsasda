import { writeFile } from 'fs/promises';

import schedule from 'node-schedule';

import {
  COMMON_EVENT_PROPERTIES,
  TASKS_UPDATED_PUSHER_EVENT,
  TASK_STATES_LABELS,
  TASK_TYPE,
  TASK_TYPE_EVENT_LABELS
} from '#constants/tasks.js';
import { sendTaskAssignmentEmail } from '#mailers/assignments.js';
import { triggerWorkspacePusherEvent } from '#services/pusher.js';
import { isEmpty } from '#utils/array/index.js';
import { composePromises } from '#utils/promises.js';
import Task from '#models/tasks.js';
import { getJobId } from '#utils/jobs.js';
import { JOBS_KEYS } from '#constants/jobs.js';
import { sendTaskReminderEmails } from '#mailers/calendarEvent.js';
import { areSameDate, parseDateToDateArray } from '#utils/date/index.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import User, { isLawyerUser } from '#models/users.js';
import { buildQuery } from '#helpers/mongo.js';
import TasksExportError from '#errors/tasksExportError.js';
import { createIcsEvents } from '#services/ics.js';

export const scheduleTaskReminder = ({ reminder, id }) =>
  schedule.scheduleJob(getJobId(JOBS_KEYS.CALENDAR_EVENT_REMINDER, id), reminder, sendTaskReminderEmails(id));

export const getTaskPageUrl = taskId =>
  `${process.env.FRONTEND_URL}/schedule${taskId ? `?task=${taskId}` : ''}`;

export const updateReminderCron = (task, body) => {
  const { _id: id, reminder: eventReminder } = task;
  const { reminder: bodyReminder } = body;
  if (!areSameDate(eventReminder, bodyReminder)) {
    return composePromises([
      () =>
        Promise.resolve(schedule.scheduledJobs[getJobId(JOBS_KEYS.CALENDAR_EVENT_REMINDER, id)]?.cancel()),
      () => scheduleTaskReminder({ reminder: bodyReminder, id })
    ])();
  }
  return task;
};

export const sendTasksUpdatedPusherEvent = (workspaceId, legalCaseId) =>
  triggerWorkspacePusherEvent({ id: workspaceId }, TASKS_UPDATED_PUSHER_EVENT, {
    pjnFile: legalCaseId
  });

export const sendTaskAssignmentEmails = async (task, user, assigneeIds, isNew = false) => {
  const assigneesToSend = isNew
    ? assigneeIds
    : assigneeIds?.filter(
        id => !task?.assignees?.some(assigneeId => assigneeId.toString() === id.toString())
      );

  if (!isEmpty(assigneesToSend)) {
    await sendTaskAssignmentEmail(task, user, assigneeIds);
  }

  return task;
};

export const updateTaskAndReminder = (body, user) => task =>
  composePromises([
    () => Promise.all([findEntityByIdAndUpdate(task, body, Task, true), task.assignees]),
    ([aTask, oldAssignees]) =>
      sendTasksUpdatedPusherEvent(user.workspace, aTask.legalCase).then(() => [aTask, oldAssignees]),
    ([aTask, oldAssignees]) =>
      sendTaskAssignmentEmails({ ...aTask?.toObject(), assignees: oldAssignees }, user, body.assignees),
    () => body?.reminder && updateReminderCron(task, body)
  ])();

export const updateTasksCaseAssignments = (legalCaseId, user, assignment) =>
  composePromises([
    () =>
      Task.updateMany(
        { legalCase: legalCaseId, workspace: user.workspace },
        { $set: { caseAssignees: assignment?.assignees || [] } }
      ),
    () => assignment
  ])();

export const getTasksFromUserWorkspace = (query, user) =>
  buildQuery({
    Model: Task,
    query,
    initialFilter: {
      workspace: user.workspace,
      ...(isLawyerUser(user) ? { caseAssignees: user.id } : {})
    },
    initialSort: {}
  }).populate([
    'legalCase',
    'legalAction',
    { path: 'assignees', select: 'name surname picture' },
    { path: 'caseAssignees', select: 'name surname picture' }
  ]);

const taskEventDescription = task => {
  const { legalCase, assignees } = task;
  const caseFields = legalCase?.caseType?.typeFields;
  const legalCaseLabel = legalCase ? `Expediente: ${caseFields?.number} - ${caseFields.cover}.\n` : '';
  const assigneesLabel = assignees?.length
    ? `Asignado a: ${assignees.map(assignee => `${assignee.name} ${assignee.surname}`).join(', ')}.\n`
    : '';
  const status = `Estado: ${TASK_STATES_LABELS[task.status]}.\n`;
  const url = `Link: ${getTaskPageUrl(task.id)}.`;
  return `${legalCaseLabel}${assigneesLabel}${status}${url}`;
};

const taskEventTitle = task =>
  task.taskType === TASK_TYPE.UNDEFINED
    ? `${task.title}`
    : `${TASK_TYPE_EVENT_LABELS[task.taskType]} - ${task.title}`;

const mapTaskToCalendarEvent = task => ({
  title: taskEventTitle(task),
  description: taskEventDescription(task),
  start: parseDateToDateArray(task.startDate),
  end: parseDateToDateArray(task.endDate),
  ...COMMON_EVENT_PROPERTIES
});

export const exportTasks = async (userId, query) => {
  const user = await User.findById(userId);
  return composePromises([
    () =>
      user
        ? getTasksFromUserWorkspace(query || {}, user)
        : Promise.reject(new TasksExportError('User not found')),
    tasks => Promise.resolve(createIcsEvents(tasks.map(mapTaskToCalendarEvent))),
    ics => writeFile(`/tmp/${user.id}.ics`, ics),
    () => ({ path: `/tmp/${user.id}.ics`, filename: `${user.id}.ics` })
  ])();
};
