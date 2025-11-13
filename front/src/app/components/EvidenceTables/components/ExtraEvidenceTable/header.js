import i18next from 'i18next';

const I18N_RESOURCE = 'ExtraEvidence';

export const HEADERS_IDS = {
  PDF: 'pdf',
  EVIDENCE_TYPE: 'evidenceType',
  DETAIL: 'detail',
  PART: 'part',
  STATUS: 'status',
  OPTIONS: 'options'
};

export const HEADER = [
  {
    id: HEADERS_IDS.PDF
  },
  {
    id: HEADERS_IDS.EVIDENCE_TYPE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.EVIDENCE_TYPE}`)
  },
  {
    id: HEADERS_IDS.DETAIL,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.DETAIL}`)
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
