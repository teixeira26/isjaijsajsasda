import i18next from 'i18next';

import styles from './styles.module.scss';

const I18N_RESOURCE = 'ExpertReportTable';

export const HEADERS_IDS = {
  EXPERT_REPORT: 'expertReport',
  EXPERTISE_OBJECTION: 'expertiseObjection',
  POINTS: 'points',
  TYPE: 'type',
  PART: 'part',
  STATUS: 'status',
  EXPERT_DATA: 'expertData',
  OPTIONS: 'options'
};

export const HEADER = [
  {
    id: HEADERS_IDS.EXPERT_REPORT,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.EXPERT_REPORT}`),
    labelClassName: styles.expertReportLabel
  },
  {
    id: HEADERS_IDS.EXPERTISE_OBJECTION,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.EXPERTISE_OBJECTION}`),
    labelClassName: styles.expertiseObjectionLabel
  },
  {
    id: HEADERS_IDS.POINTS,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.POINTS}`)
  },
  {
    id: HEADERS_IDS.TYPE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.TYPE}`)
  },
  {
    id: HEADERS_IDS.PART,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.PART}`)
  },
  {
    id: HEADERS_IDS.STATUS,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.STATUS}`)
  },
  {
    id: HEADERS_IDS.EXPERT_DATA,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.EXPERT_DATA}`),
    labelClassName: styles.expertDataLabel
  },
  { id: HEADERS_IDS.OPTIONS }
];
