import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';

import styles from './styles.module.scss';

export const PAGE_SIZE = 4;

export const SEARCH_GROUP = {
  placeholder: i18next.t('ActionTable:searchBar'),
  values: [
    {
      field: 'description'
    }
  ]
};

export const FILTER_GROUPS = [
  {
    label: i18next.t('ActionTableFilters:pjnLoadDate'),
    field: 'loadDate',
    type: FILTER_TYPES.DATE_RANGE,
    innerContainerClassName: styles.datePickerContainer
  }
];
