import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';
import { MONGO_KEYS } from '#constants/query';
import { STATUS, TYPE } from '#constants/tasks';

import { mapAssignees, mapFilters, mapLegalCaseOptions } from './mappers';

const { AUDIENCE, REMINDER, EXPIRATION, OTHER, UNDEFINED } = TYPE;
const { FINISHED, IN_PROGRESS, PENDING } = STATUS;

const translateType = key => i18next.t(`TaskType:${key}`);

export const TASK_TYPE_FILTER = {
  label: translateType('groupName'),
  field: 'taskType',
  type: FILTER_TYPES.CHECKBOX,
  options: mapFilters([
    {
      label: translateType(AUDIENCE),
      value: [AUDIENCE],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateType(REMINDER),
      value: [REMINDER],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateType(EXPIRATION),
      value: [EXPIRATION],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateType(OTHER),
      value: [OTHER, UNDEFINED],
      dbKey: MONGO_KEYS.IN
    }
  ])
};

const translateStatus = key => i18next.t(`TaskStatus:${key}`);

export const TASK_STATUS_FILTER = {
  label: translateStatus('groupName'),
  field: 'status',
  type: FILTER_TYPES.CHECKBOX,
  options: [
    {
      label: translateStatus(FINISHED),
      value: [FINISHED],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateStatus(IN_PROGRESS),
      value: [IN_PROGRESS],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateStatus(PENDING),
      value: [PENDING],
      dbKey: MONGO_KEYS.IN
    }
  ]
};

export const getTaskLegalCaseFilter = ({ importedCases, caseSearchValue, setCaseSearchValue }) => ({
  label: i18next.t('Task:legalCases'),
  field: 'legalCase',
  type: FILTER_TYPES.CHECKBOX,
  containerClassName: '!mb-px',
  innerContainerClassName:
    'flex flex-col !max-h-128 !w-124 !overflow-auto border-t-[1.5px] ml-0 rounded-md !-mt-[0.1rem] !z-50 mb-2',
  options: mapLegalCaseOptions(importedCases),
  emptyState: i18next.t('Task:emptyLegalCases'),
  searchPlaceholder: i18next.t('TaskCase:legalCasesearchPlaceholder'),
  searchValue: caseSearchValue,
  setSearchValue: setCaseSearchValue
});

export const getTaskAssigneesFilter = ({ assignees, assigneeSearchValue, setAssigneeSearchValue }) => ({
  label: i18next.t('Task:assignees'),
  field: 'assignees',
  type: FILTER_TYPES.CHECKBOX,
  innerContainerClassName: 'flex flex-col !max-h-128 !overflow-auto',
  options: mapAssignees(assignees),
  emptyState: i18next.t('Task:emptyAssignes'),
  searchPlaceholder: i18next.t('Task:searchAssignees'),
  searchValue: assigneeSearchValue,
  setSearchValue: setAssigneeSearchValue
});
