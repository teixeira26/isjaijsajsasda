import i18next from 'i18next';

import { STATUS } from '#constants/tasks';

const { PENDING, FINISHED, IN_PROGRESS } = STATUS;

export const STATUS_COLOR = {
  [PENDING]: { bgColor: 'bg-neutral-500', borderColor: 'border-neutral-500' },
  [FINISHED]: { bgColor: 'bg-primary-300', borderColor: 'border-primary-300' },
  [IN_PROGRESS]: { bgColor: 'bg-blue-100', borderColor: 'border-blue-100' }
};

const translateStatus = key => i18next.t(`TaskHeaders:${key}`);

export const HEADERS = [
  { id: 'taskType', label: translateStatus('taskType') },
  { id: 'assignees', label: translateStatus('assignees') },
  { id: 'startDate', label: translateStatus('startDate') },
  { id: 'endDate', label: translateStatus('endDate') },
  { id: 'options' }
];
