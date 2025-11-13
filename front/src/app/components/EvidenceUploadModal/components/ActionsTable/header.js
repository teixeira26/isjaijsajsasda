import i18next from 'i18next';

import styles from './styles.module.scss';

const I18N_RESOURCE = 'ActionTable';

export const HEADER_IDS = {
  PDF: 'pdf',
  DESCRIPTION: 'description',
  PRESENTATION_DATE: 'presentationDate',
  LOAD_DATE: 'loadDate',
  OPTIONS: 'options'
};

export const FIELDS = {
  [HEADER_IDS.PRESENTATION_DATE]: 'presentationDate',
  [HEADER_IDS.LOAD_DATE]: 'loadDate'
};

export const HEADERS = [
  { id: HEADER_IDS.PDF },
  {
    id: HEADER_IDS.DESCRIPTION,
    label: i18next.t(`${I18N_RESOURCE}:${HEADER_IDS.DESCRIPTION}`)
  },
  {
    id: HEADER_IDS.PRESENTATION_DATE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADER_IDS.PRESENTATION_DATE}`),
    field: FIELDS[HEADER_IDS.PRESENTATION_DATE],
    labelClassName: styles.presentationDateLabel
  },
  {
    id: HEADER_IDS.LOAD_DATE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADER_IDS.LOAD_DATE}`),
    field: FIELDS[HEADER_IDS.LOAD_DATE],
    className: '!w-45'
  },
  { id: HEADER_IDS.OPTIONS }
];
