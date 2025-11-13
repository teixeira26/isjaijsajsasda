import i18next from 'i18next';

import { defaultFunction } from '#utils/functions';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';
import { TASK_TYPE_FILTER, getTaskAssigneesFilter, getTaskLegalCaseFilter } from '#constants/Filters/Task';
import { includesSearchValue } from '#components/FileDetails/components/FileInformation/components/SearchList/utils';

import { BUTTONS_IDS } from './constants';

export const getConfirmDeleteButtons = ({
  onCancel = defaultFunction,
  onConfirmDelete = defaultFunction
}) => [
  {
    key: BUTTONS_IDS.CANCEL,
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    buttonChildren: i18next.t(`Buttons:${BUTTONS_IDS.CANCEL}`),
    onClick: onCancel
  },
  {
    key: BUTTONS_IDS.DELETE,
    stylized: true,
    buttonChildren: i18next.t(`Buttons:${BUTTONS_IDS.DELETE}`),
    onClick: onConfirmDelete
  }
];

export const searchLegalCase = (importedCases, searchValue) =>
  importedCases?.filter(element => {
    const { cover, number } = element;
    return searchValue?.every(search => includesSearchValue([cover, number], search));
  });

export const getFilters = ({
  importedCases,
  assignees,
  assigneeSearchValue,
  setAssigneeSearchValue,
  caseSearchValue,
  setCaseSearchValue
}) => [
  getTaskLegalCaseFilter({ importedCases, caseSearchValue, setCaseSearchValue }),
  { ...TASK_TYPE_FILTER, innerContainerClassName: 'py-2' },
  getTaskAssigneesFilter({ assignees, assigneeSearchValue, setAssigneeSearchValue })
];
