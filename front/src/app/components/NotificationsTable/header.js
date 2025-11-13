import i18next from 'i18next';

import styles from './styles.module.scss';

const I18N_RESOURCE = 'NotificationTable';

export const HEADERS_IDS = {
  BELL: 'bell',
  NOTIFICATION_DATE: 'notificationDate',
  FILE_NUMBER: 'fileNumber',
  COVER: 'cover',
  PDF: 'pdf'
};

export const HEADER = [
  {
    id: HEADERS_IDS.BELL
  },
  {
    id: HEADERS_IDS.NOTIFICATION_DATE,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.NOTIFICATION_DATE}`),
    className: styles.dateHeader
  },
  {
    id: HEADERS_IDS.FILE_NUMBER,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.FILE_NUMBER}`)
  },
  {
    id: HEADERS_IDS.COVER,
    label: i18next.t(`${I18N_RESOURCE}:${HEADERS_IDS.COVER}`)
  },
  {
    id: HEADERS_IDS.PDF
  }
];
