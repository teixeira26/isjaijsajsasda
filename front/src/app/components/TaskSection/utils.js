import i18next from 'i18next';

import { FILTER_TYPES } from '../FilterButton/constants';

import { TASK_STATUS_FILTER, TASK_TYPE_FILTER } from '#constants/Filters/Task';
import { MONGO_KEYS } from '#constants/query';
import { PJN_FILE_TYPE } from '#constants/pjn/files';
import { STATUS } from '#constants/tasks';
import { TASKS_UPDATED_PUSHER_EVENT } from '#constants/legalCases';

const { PENDING, FINISHED, IN_PROGRESS } = STATUS;

const getTasksByStatus = (status, tasks) => tasks.filter(task => task?.status === status);

export const getTasksSections = fullTasks =>
  [FINISHED, IN_PROGRESS, PENDING].map(status => {
    const tasks = getTasksByStatus(status, fullTasks);
    return {
      key: status,
      status,
      tasks
    };
  });

export const getFilters = (assignedFiles = []) => [
  TASK_TYPE_FILTER,
  TASK_STATUS_FILTER,
  {
    field: '_id',
    type: FILTER_TYPES.CHECKBOX,
    noSlideDown: true,
    options: [
      {
        label: i18next.t(`Task:${PJN_FILE_TYPE.ASSIGNED}`),
        value: assignedFiles,
        dbKey: MONGO_KEYS.IN,
        labelClassName: 'font-bold mx-2 text-lg text-ubuntu-primary'
      }
    ]
  }
];

export const connectToPusherUpdateTaskEvent = (pusherChannel, pusher, action) => {
  pusher.unsubscribe(pusherChannel);
  const channel = pusher.subscribe(pusherChannel);
  channel.bind(TASKS_UPDATED_PUSHER_EVENT, action);
};
