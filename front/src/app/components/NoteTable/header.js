import i18next from 'i18next';

import { HEADER_IDS } from './constants';

export const HEADERS = [
  {
    id: HEADER_IDS.DATE,
    label: i18next.t(`NoteTable:${HEADER_IDS.DATE}`),
    field: 'date'
  },
  {
    id: HEADER_IDS.INTERVENER,
    label: i18next.t(`NoteTable:${HEADER_IDS.INTERVENER}`)
  },
  {
    id: HEADER_IDS.DETAIL,
    label: i18next.t(`NoteTable:${HEADER_IDS.DETAIL}`)
  }
];
