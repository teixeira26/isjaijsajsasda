import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';

import styles from './styles.module.scss';

export const PAGE_SIZE = 7;

export const SEARCH_GROUP = {
  placeholder: i18next.t('NotificationTable:searchBar'),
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
    label: i18next.t('NotificationTable:filterTitle'),
    field: 'date',
    type: FILTER_TYPES.DATE_RANGE_AGGREGATION,
    innerContainerClassName: styles.datePickerContainer
  }
];
