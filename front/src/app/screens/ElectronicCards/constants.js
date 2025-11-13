import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';
import { MONGO_KEYS } from '#constants/query';

export const PAGE_SIZE = 7;

export const SEARCH_GROUP = {
  placeholder: i18next.t('ElectronicCards:searchBar'),
  values: [
    {
      field: 'pjnFile.number'
    },
    {
      field: 'pjnFile.cover'
    }
  ]
};

export const FILTER_GROUPS = [
  {
    field: 'onlyAssigned',
    type: FILTER_TYPES.CHECKBOX_ACTIVATED,
    containerClassName: 'mt-2',
    noSlideDown: true,
    options: [
      {
        label: i18next.t('ElectronicCards:showOnlyAssigned'),
        value: true,
        dbKey: MONGO_KEYS.IN,
        labelClassName: 'font-bold mx-2 text-lg text-ubuntu-primary'
      }
    ]
  },
  {
    label: i18next.t('ElectronicCards:filterTitle'),
    field: 'date',
    type: FILTER_TYPES.DATE_RANGE_AGGREGATION,
    innerContainerClassName: 'bg-white rounded-lg'
  }
];
