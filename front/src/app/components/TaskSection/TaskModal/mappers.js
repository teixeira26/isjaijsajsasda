import { isEmptyObject } from '@Zerf-dev/utils';

import { getReminderOption, legalActionToOption, legalCasesToOption } from '../../CreateEventModal/utils';

import { convertToDate, mergeObjectDates } from '#utils/date';
import { convertToLink, isEmptyElement } from '#utils/array';

import { FIELDS } from './constants';
import { getDefaultStatus, getTaskTypeOption } from './utils';

export const mapFormData = ({
  type,
  status,
  startDate,
  endDate,
  reminder,
  legalAction,
  legalCase,
  audienceLink,
  assignees,
  files,
  description,
  title,
  caseAssignees
}) => ({
  taskType: type.value,
  status: status?.value,
  startDate: mergeObjectDates(startDate),
  endDate: mergeObjectDates(endDate),
  reminder: !!reminder?.label && reminder?.value(mergeObjectDates(startDate)),
  legalCase: legalCase?.value?.id,
  legalAction: legalAction?.value?.id,
  audienceLink: audienceLink && convertToLink(audienceLink),
  assignees: assignees?.map(({ id }) => id),
  caseAssignees: caseAssignees?.map(({ id }) => id),
  files,
  description,
  title
});

export const mapTaskData = ({
  id,
  status,
  title,
  description,
  taskType,
  reminder,
  startDate,
  endDate,
  assignees,
  audienceLink,
  legalAction,
  legalCase,
  files,
  caseAssignees
}) => ({
  [FIELDS.TASK_TITLE]: title,
  [FIELDS.TASK_DESCRIPTION]: description,
  [FIELDS.TASK_LINK]: audienceLink,
  [FIELDS.TASK_STATUS]: getDefaultStatus(status),
  [FIELDS.TASK_TYPE]: getTaskTypeOption(taskType),
  [FIELDS.REMINDER]: reminder ? getReminderOption(convertToDate(startDate), convertToDate(reminder)) : null,
  [FIELDS.START_DATE]: {
    date: convertToDate(startDate),
    time: convertToDate(startDate)
  },
  [FIELDS.END_DATE]: {
    date: convertToDate(endDate),
    time: convertToDate(endDate)
  },
  [FIELDS.TASK_ASSIGNEES]: assignees,
  [FIELDS.LEGAL_CASE]: !legalCase || isEmptyObject(legalCase) ? null : legalCasesToOption(legalCase),
  [FIELDS.LEGAL_ACTION]: legalAction ? legalActionToOption(legalAction) : null,
  [FIELDS.FILES]: !files || isEmptyElement(files) ? [] : files.map(item => ({ file: item })),
  [FIELDS.TASK]: id,
  [FIELDS.CASE_ASSIGNEES]: caseAssignees
});
