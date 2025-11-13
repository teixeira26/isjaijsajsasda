import i18next from 'i18next';

import { FILE_STATUS_FILTERS } from '#constants/Filters/FileStatus';

import styles from './styles.module.scss';

export const PAGE_SIZE = 3;

export const HEADER_IDS = {
  DEPENDENCE: 'dependence',
  COVER: 'cover',
  STATUS: 'status',
  LAST_ACTION: 'lastAction',
  FILE: 'file',
  IMPORT: 'import'
};

export const HEADERS = [
  {
    id: HEADER_IDS.FILE,
    label: i18next.t(`VinculatedFilesHeaders:${HEADER_IDS.FILE}`)
  },
  {
    id: HEADER_IDS.DEPENDENCE,
    label: i18next.t(`VinculatedFilesHeaders:${HEADER_IDS.DEPENDENCE}`)
  },
  {
    id: HEADER_IDS.COVER,
    label: i18next.t(`VinculatedFilesHeaders:${HEADER_IDS.COVER}`)
  },
  {
    id: HEADER_IDS.LAST_ACTION,
    label: i18next.t(`VinculatedFilesHeaders:${HEADER_IDS.LAST_ACTION}`),
    field: 'caseType.typeFields.lastAction',
    labelClassName: styles.lastAction
  },
  {
    id: HEADER_IDS.STATUS,
    label: i18next.t(`VinculatedFilesHeaders:${HEADER_IDS.STATUS}`)
  },
  {
    id: HEADER_IDS.IMPORT
  }
];

export const FILTER_GROUPS = [FILE_STATUS_FILTERS];

export const SEARCH_GROUP = {
  placeholder: i18next.t('VinculatedFilesTable:searchBar'),
  values: [
    {
      field: 'caseType.typeFields.number',
      type: 'number'
    },
    {
      field: 'caseType.typeFields.dependence',
      type: 'string'
    },
    {
      field: 'caseType.typeFields.cover',
      type: 'string'
    }
  ]
};
