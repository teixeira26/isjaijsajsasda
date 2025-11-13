import i18next from 'i18next';

const I18N_RESOURCE = 'TestimonialEvidence';

export const HEADERS_IDS = {
  AUDIENCE_RECORD: 'audienceRecord',
  DIGITAL_DOCUMENT: 'digitalDocument',
  AUDIENCE_DATE: 'audienceDate',
  WITNESSES_NAMES: 'witnessesNames',
  CALL_NUMBER: 'callNumber',
  WITNESS_DATA: 'witnessData',
  VIRTUAL_AUDIENCE: 'virtualAudience',
  OPTIONS: 'options'
};

export const HEADER = [
  {
    id: HEADERS_IDS.AUDIENCE_RECORD,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.AUDIENCE_RECORD}`)
  },
  {
    id: HEADERS_IDS.DIGITAL_DOCUMENT,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.DIGITAL_DOCUMENT}`)
  },
  {
    id: HEADERS_IDS.AUDIENCE_DATE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.AUDIENCE_DATE}`)
  },
  {
    id: HEADERS_IDS.WITNESSES_NAMES,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.WITNESSES_NAMES}`)
  },
  {
    id: HEADERS_IDS.CALL_NUMBER,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.CALL_NUMBER}`)
  },
  {
    id: HEADERS_IDS.WITNESS_DATA,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.WITNESS_DATA}`)
  },
  {
    id: HEADERS_IDS.VIRTUAL_AUDIENCE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.VIRTUAL_AUDIENCE}`)
  },
  { id: HEADERS_IDS.OPTIONS }
];
