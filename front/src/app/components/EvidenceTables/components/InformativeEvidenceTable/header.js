import i18next from 'i18next';

import styles from './styles.module.scss';

const I18N_RESOURCE = 'InformativeEvidence';

export const HEADERS_IDS = {
  RESPONSE: 'response',
  JUDICIAL_OFFICE_BODY: 'judicialOfficeBody',
  JUDICIAL_OFFICE: 'judicialOffice',
  REQUEST: 'request',
  PART: 'part',
  STATUS: 'status',
  OPTIONS: 'options'
};

export const HEADER = [
  {
    id: HEADERS_IDS.RESPONSE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.RESPONSE}`)
  },
  {
    id: HEADERS_IDS.JUDICIAL_OFFICE_BODY,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.JUDICIAL_OFFICE_BODY}`),
    labelClassName: styles.judicialOfficeBody
  },
  {
    id: HEADERS_IDS.JUDICIAL_OFFICE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.JUDICIAL_OFFICE}`)
  },
  {
    id: HEADERS_IDS.REQUEST,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.REQUEST}`)
  },
  {
    id: HEADERS_IDS.PART,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.PART}`)
  },
  {
    id: HEADERS_IDS.STATUS,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.STATUS}`)
  },
  { id: HEADERS_IDS.OPTIONS }
];
