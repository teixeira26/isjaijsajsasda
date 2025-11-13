import i18next from 'i18next';

import styles from './styles.module.scss';

export const HEADER_IDS = {
  FAVORITE: 'favorite',
  NUMBER: 'number',
  TYPE: 'type',
  COVER: 'cover',
  LAST_ACTION: 'lastAction',
  STATUS: 'status',
  ACTIONS: 'actions',
  JURISDICTION: 'jurisdiction',
  ASSIGNEES: 'assignees',
  CREDENTIALS: 'credentials'
};

export const headers = [
  { id: HEADER_IDS.FAVORITE },
  { id: HEADER_IDS.ASSIGNEES },
  { id: HEADER_IDS.NUMBER, label: i18next.t(`PJNHeader:${HEADER_IDS.NUMBER}`), className: styles.number },
  { id: HEADER_IDS.CREDENTIALS, label: i18next.t(`PJNHeader:${HEADER_IDS.CREDENTIALS}`) },
  {
    id: HEADER_IDS.JURISDICTION,
    label: i18next.t(`PJNHeader:${HEADER_IDS.JURISDICTION}`)
  },
  {
    id: HEADER_IDS.COVER,
    label: i18next.t(`PJNHeader:${HEADER_IDS.COVER}`)
  },
  { id: HEADER_IDS.STATUS, label: i18next.t(`PJNHeader:${HEADER_IDS.STATUS}`) },
  {
    id: HEADER_IDS.LAST_ACTION,
    label: i18next.t(`PJNHeader:${HEADER_IDS.LAST_ACTION}`),
    field: 'caseType.typeFields.lastAction',
    labelClassName: styles.content
  },
  { id: HEADER_IDS.ACTIONS }
];
