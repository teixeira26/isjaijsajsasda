import i18next from 'i18next';

const I18N_RESOURCE = 'ElectronicCards';

export const HEADERS_IDS = {
  NOTIFICATION_DATE: 'notificationDate',
  ASSIGNEES: 'assignees',
  CREDENTIALS: 'credentials',
  FILE_NUMBER: 'fileNumber',
  COVER: 'cover',
  PDF: 'pdf'
};

export const HEADER = [
  {
    id: HEADERS_IDS.NOTIFICATION_DATE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.NOTIFICATION_DATE}`),
    className: 'whitespace-normal'
  },
  {
    id: HEADERS_IDS.ASSIGNEES
  },
  {
    id: HEADERS_IDS.FILE_NUMBER,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.FILE_NUMBER}`)
  },
  {
    id: HEADERS_IDS.CREDENTIALS,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.CREDENTIALS}`)
  },
  {
    id: HEADERS_IDS.COVER,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.COVER}`)
  },
  {
    id: HEADERS_IDS.PDF
  }
];
