import i18next from 'i18next';

import styles from './styles.module.scss';

const I18N_RESOURCE = 'DocumentaryEvidence';

export const HEADERS_IDS = {
  PDF: 'pdf',
  DETAIL: 'detail',
  PART: 'part',
  OPTIONS: 'options'
};

export const HEADER = [
  {
    id: HEADERS_IDS.PDF
  },
  {
    id: HEADERS_IDS.DETAIL,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.DETAIL}`),
    labelClassName: styles.label
  },
  {
    id: HEADERS_IDS.PART,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.PART}`)
  },
  {
    id: HEADERS_IDS.OPTIONS
  }
];
