import i18next from 'i18next';

import { FILTER_TYPES } from '../FilterButton/constants';

import { ACTION_TYPE_FILTER } from '#constants/Filters/actionType';

import styles from './styles.module.scss';

export const PAGE_SIZE = 5;

export const TIME_TO_REMOVE_QUERY = 3000;

export const HEADER_IDS = {
  COMMENTS: 'comments',
  PDF: 'pdf',
  DESCRIPTION: 'description',
  TYPE: 'type',
  PRESENTATION_DATE: 'presentationDate',
  LOAD_DATE: 'loadDate',
  OPTIONS: 'options'
};

export const INITIAL_ORDER = {
  [HEADER_IDS.LOAD_DATE]: -1
};

export const FIELDS = {
  [HEADER_IDS.PRESENTATION_DATE]: 'presentationDate',
  [HEADER_IDS.LOAD_DATE]: 'loadDate'
};

export const HEADERS = [
  { id: HEADER_IDS.COMMENTS },
  { id: HEADER_IDS.PDF },
  {
    id: HEADER_IDS.DESCRIPTION,
    label: i18next.t(`ActionTable:${HEADER_IDS.DESCRIPTION}`)
  },
  {
    id: HEADER_IDS.TYPE,
    label: i18next.t(`ActionTable:${HEADER_IDS.TYPE}`)
  },
  {
    id: HEADER_IDS.PRESENTATION_DATE,
    label: i18next.t(`ActionTable:${HEADER_IDS.PRESENTATION_DATE}`),
    field: FIELDS[HEADER_IDS.PRESENTATION_DATE],
    labelClassName: 'w-36'
  },
  {
    id: HEADER_IDS.LOAD_DATE,
    label: i18next.t(`ActionTable:${HEADER_IDS.LOAD_DATE}`),
    field: FIELDS[HEADER_IDS.LOAD_DATE],
    labelClassName: 'w-32'
  }
].map(header => ({ ...header, className: '!pl-6' }));

export const FILTER_GROUPS = [
  ACTION_TYPE_FILTER,
  {
    label: i18next.t('ActionTableFilters:pjnLoadDate'),
    field: 'loadDate',
    type: FILTER_TYPES.DATE_RANGE,
    innerContainerClassName: styles.datePickerContainer
  }
];

export const SEARCH_GROUP = {
  placeholder: i18next.t('ActionTable:searchBar'),
  values: [
    {
      field: 'description'
    },
    {
      field: 'type'
    }
  ]
};
