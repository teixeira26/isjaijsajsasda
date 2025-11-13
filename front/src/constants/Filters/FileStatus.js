import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';
import { MONGO_KEYS } from '#constants/query';
import { PJN_FILE_STATUS, PJN_FILE_STATUS_VALUES } from '#constants/pjn/files';

import { mapFilters } from './mappers';

const translateFileStatus = key => i18next.t(`FileStatus:${key}`);

export const FILE_STATUS_FILTERS = {
  label: translateFileStatus('groupName'),
  field: 'caseType.typeFields.status',
  type: FILTER_TYPES.CHECKBOX,
  innerContainerClassName: 'py-2',
  options: mapFilters([
    {
      label: translateFileStatus(PJN_FILE_STATUS.LETTER),
      value: [PJN_FILE_STATUS_VALUES.LETTER],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateFileStatus(PJN_FILE_STATUS.OFFICE),
      value: [PJN_FILE_STATUS_VALUES.OFFICE],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateFileStatus(PJN_FILE_STATUS.TURN),
      value: [PJN_FILE_STATUS_VALUES.TURN],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateFileStatus(PJN_FILE_STATUS.LOAN),
      value: [PJN_FILE_STATUS_VALUES.LOAN],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateFileStatus(PJN_FILE_STATUS.REMISION),
      value: [PJN_FILE_STATUS_VALUES.REMISSION],
      dbKey: MONGO_KEYS.IN
    }
  ])
};
