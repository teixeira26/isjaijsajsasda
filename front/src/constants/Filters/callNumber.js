import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';
import { MONGO_KEYS } from '#constants/query';

const translateCallNumber = key => i18next.t(`CallNumber:${key}`);

export const CALL_NUMBER_FILTERS = {
  label: translateCallNumber('groupName'),
  field: 'evidenceType.typeFields.callNumber',
  type: FILTER_TYPES.CHECKBOX,
  options: [
    {
      label: translateCallNumber('firstCall'),
      value: [translateCallNumber('firstCall')],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateCallNumber('secondCall'),
      value: [translateCallNumber('secondCall')],
      dbKey: MONGO_KEYS.IN
    }
  ]
};
