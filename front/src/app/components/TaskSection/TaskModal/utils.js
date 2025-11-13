import i18next from 'i18next';
import { addHours } from '@Zerf-dev/utils';

import TaskStatus from '../TaskStatus';
import { TYPE_COLOR } from '../TaskRow/constants';

import { BUTTON_INTENTS } from '#components/StyledButton/constants';
import Select from '#components/Select';
import { TYPE } from '#components/Select/constants';
import { currentDate, roundHour } from '#utils/date';
import { MODAL_MODE } from '#constants/modal';
import TasksActions from '#redux/Tasks/actions';
import { REMINDER_OPTIONS } from '#components/CreateEventModal/constants';
import { TYPE as TASK_TYPE, STATUS } from '#constants/tasks';
import { requiredValidation } from '#utils/validations';
import MappingFormInput from '#components/MappingFormInput';
import InputWrapper from '#components/EvidenceUploadModal/components/InputWrapper';
import { identity } from '#utils/functions';
import { legalCasesToOption } from '#components/CreateEventModal/utils';

import { mapTaskData } from './mappers';
import { FIELDS } from './constants';
import TaskDate from './TaskDate';
import TaskReminder from './TaskReminder';
import TaskAssignees from './TaskAssignees';

export const getDefaultStatus = status => ({
  value: status,
  label: i18next.t(`TaskStatus:${status}`)
});

export const getTaskTypeOption = type => ({
  value: type,
  label: i18next.t(`TaskType:${type}`)
});

export const getDefaultValues = (taskId, status, legalCase) => ({
  [FIELDS.TASK_TITLE]: '',
  [FIELDS.TASK_DESCRIPTION]: '',
  [FIELDS.FILES]: [],
  [FIELDS.TASK_ASSIGNEES]: [],
  [FIELDS.TASK_STATUS]: getDefaultStatus(status),
  [FIELDS.START_DATE]: {
    date: currentDate(),
    time: roundHour(currentDate())
  },
  [FIELDS.END_DATE]: {
    date: currentDate(),
    time: addHours(currentDate(), 1)
  },
  [FIELDS.REMINDER]: REMINDER_OPTIONS[0],
  [FIELDS.TASK_TYPE]: getTaskTypeOption(TASK_TYPE.UNDEFINED),
  [FIELDS.TASK]: taskId,
  ...(legalCase
    ? {
        [FIELDS.LEGAL_CASE]: legalCasesToOption(legalCase),
        [FIELDS.CASE_ASSIGNEES]: legalCase?.assignees || []
      }
    : {
        [FIELDS.CASE_ASSIGNEES]: []
      })
});

export const getButtons = ({ onCancel, onSave, loading }) => [
  {
    id: 'cancel',
    type: 'button',
    className: '!w-44',
    buttonChildren: i18next.t('Buttons:cancel'),
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    onClick: onCancel
  },
  {
    id: 'saveTask',
    type: 'button',
    className: '!w-44',
    buttonChildren: i18next.t('Buttons:save'),
    stylized: true,
    loading,
    onClick: onSave
  }
];

const getOptions = (options, label) =>
  options.map(value => ({ value, label: i18next.t(`${label}:${value}`) }));

const { PENDING, FINISHED, IN_PROGRESS } = STATUS;

const getStatusOptions = () => getOptions([PENDING, FINISHED, IN_PROGRESS], 'TaskStatus');

export const getHeaderComponents = getValues => [
  {
    id: FIELDS.TASK_STATUS,
    name: FIELDS.TASK_STATUS,
    Input: InputWrapper,
    Component: Select,
    type: TYPE.SINGLE_OPTION,
    defaultValue: getValues(FIELDS.TASK_STATUS),
    options: getStatusOptions(),
    optionToValue: identity,
    mapValueToOption: identity,
    className: 'relative flex h-9 !w-52 flex-col',
    selectClassName: 'w-full h-9 outline-1 outline-neutral-500',
    optionClassName: 'h-8 pl-4 cursor-pointer',
    optionsContainerClassName: 'py-2',
    OptionComponent: TaskStatus,
    SelectedComponent: TaskStatus,
    dividerClassName: 'h-full w-px bg-neutral-400'
  },
  {
    id: FIELDS.TASK_ASSIGNEES,
    Component: TaskAssignees,
    name: FIELDS.TASK_ASSIGNEES,
    dividerClassName: 'h-full w-px bg-neutral-400'
  },
  {
    id: FIELDS.START_DATE,
    Component: TaskDate,
    name: FIELDS.START_DATE,
    tooltip: i18next.t('Task:startDate')
  },
  {
    id: FIELDS.END_DATE,
    Component: TaskDate,
    name: FIELDS.END_DATE,
    tooltip: i18next.t('Task:endDate')
  },
  {
    id: FIELDS.REMINDER,
    Component: TaskReminder,
    name: FIELDS.REMINDER,
    dividerClassName: 'h-full w-px bg-neutral-400'
  }
];

export const getComponents = getValues => [
  {
    id: FIELDS.TASK_DESCRIPTION,
    name: FIELDS.TASK_DESCRIPTION,
    Input: MappingFormInput,
    labelClassName: 'hidden',
    textArea: true,
    withTextAreaClassName: false,
    inputClassName: 'hover:cursor-text items-start !h-full py-2',
    containerClassName: 'h-full w-full',
    showIcon: false,
    showError: false,
    placeholder: i18next.t('TaskModal:descriptionPlaceholder'),
    placeholderClassName: 'h-full py-2',
    className: 'h-[83%] w-full justify-start'
  },
  {
    id: FIELDS.TASK_LINK,
    name: FIELDS.TASK_LINK,
    Input: MappingFormInput,
    label: i18next.t('TaskModal:linkLabel'),
    hide: getValues(FIELDS.TASK_TYPE)?.value !== TASK_TYPE.AUDIENCE,
    className: 'mt-1 w-full'
  }
];

const { UNDEFINED, AUDIENCE, EXPIRATION, REMINDER, OTHER } = TASK_TYPE;

const getTaskOptions = () => getOptions([AUDIENCE, REMINDER, EXPIRATION, OTHER, UNDEFINED], 'TaskType');

export const getTitleStatusComponents = ({ clearErrors, getValues }) => [
  {
    id: FIELDS.TASK_TITLE,
    name: FIELDS.TASK_TITLE,
    Input: MappingFormInput,
    type: 'text',
    placeholder: i18next.t('TaskModal:titlePlaceholder'),
    validation: requiredValidation(i18next.t('TaskModal:titleRequired')),
    labelClassName: 'hidden',
    className: 'relative flex h-11 w-3/5 flex-col',
    inputClassName: 'hover:border-primary-300 hover:cursor-text !h-[38px]',
    containerClassName: 'h-9 w-full',
    showIcon: false,
    resetErrorOnChange: clearErrors,
    errorClassName: '!p-0 !mt-0'
  },
  {
    id: FIELDS.TASK_TYPE,
    name: FIELDS.TASK_TYPE,
    Input: InputWrapper,
    Component: Select,
    type: TYPE.SINGLE_OPTION,
    options: getTaskOptions(),
    optionToValue: identity,
    mapValueToOption: identity,
    className: 'relative flex h-9 !w-52 flex-col',
    selectClassName: '!w-52 outline-1 outline-neutral-500 !px-4 !py-3 !h-9',
    optionClassName: 'h-8 pl-4 cursor-pointer',
    optionsContainerClassName: 'py-2',
    OptionComponent: TaskStatus,
    SelectedComponent: TaskStatus,
    colors: TYPE_COLOR,
    defaultValue: getValues(FIELDS.TASK_TYPE)
  }
];

export const getActionAndDefaultValues = ({
  mode = MODAL_MODE.CREATE,
  task,
  status,
  legalCase,
  currentUser,
  currentWorkspace
}) =>
  ({
    [MODAL_MODE.CREATE]: {
      action: data => TasksActions.createTask(data, currentUser, currentWorkspace),
      defaultValues: getDefaultValues(task?.id, status, legalCase)
    },
    [MODAL_MODE.EDIT]: {
      action: data => TasksActions.updateTask({ id: task?.id, data }, currentUser, currentWorkspace, task),
      defaultValues: task && mapTaskData(task)
    }
  }[mode]);
