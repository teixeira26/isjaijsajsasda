import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';
import { PJN_ACTION_TYPE_VALUES } from '#constants/pjn/action';
import { MONGO_KEYS } from '#constants/query';

const translate = key => i18next.t(`ActionsType:${key}`);

export const ACTION_TYPE_FILTER = {
  label: translate('groupName'),
  field: 'type',
  type: FILTER_TYPES.CHECKBOX,
  options: [
    {
      label: translate('writed'),
      value: [PJN_ACTION_TYPE_VALUES.INCORPORATED, PJN_ACTION_TYPE_VALUES.ADDED],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate('office'),
      value: [PJN_ACTION_TYPE_VALUES.SIGNATURE_OFFICE],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate('stateChanges'),
      value: [PJN_ACTION_TYPE_VALUES.MOVEMENT, PJN_ACTION_TYPE_VALUES.CHANGE_FILE_STATE],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate('others'),
      value: Object.values(PJN_ACTION_TYPE_VALUES),
      dbKey: MONGO_KEYS.NIN
    }
  ]
};
