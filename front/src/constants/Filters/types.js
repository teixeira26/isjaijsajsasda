import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';
import { MONGO_KEYS } from '#constants/query';
import { PJN_FILE_TYPE } from '#constants/pjn/files';

import { mapFilters } from './mappers';

const translateFileType = key => i18next.t(`FileType:${key}`);

export const getTypeFilters = (favoritesFiles = [], assignedFiles = []) => ({
  label: translateFileType('groupName'),
  field: '_id',
  type: FILTER_TYPES.INTERSECT_CHECKBOX,
  innerContainerClassName: 'py-2',
  options: mapFilters([
    {
      label: translateFileType(PJN_FILE_TYPE.FAVORITES),
      value: favoritesFiles,
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translateFileType(PJN_FILE_TYPE.ASSIGNED),
      value: assignedFiles,
      dbKey: MONGO_KEYS.IN
    }
  ])
});
