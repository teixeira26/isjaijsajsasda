import i18next from 'i18next';

import { HEADERS_IDS } from '../../header';

import { ReactComponent as Bell } from '#assets/bell.svg';
import { ReactComponent as File } from '#assets/file.svg';
import IconButton from '#components/IconButton';

import styles from './styles.module.scss';

export const getNotificationRowItems = ({ date, number, cover, pdfWasOpened = true, handleOpen }) => [
  {
    id: HEADERS_IDS.BELL,
    child: <Bell />,
    className: !pdfWasOpened && styles.bellDecoration
  },
  {
    id: HEADERS_IDS.NOTIFICATION_DATE,
    child: date
  },
  {
    id: HEADERS_IDS.FILE_NUMBER,
    child: number,
    itemContainer: styles.number
  },
  {
    id: HEADERS_IDS.COVER,
    child: cover,
    className: styles.longValues,
    itemContainer: styles.longValuesContainer
  },
  {
    id: HEADERS_IDS.PDF,
    Component: IconButton,
    label: i18next.t('Buttons:viewPDF'),
    itemContainer: styles.pdfIcon,
    child: <File />,
    onClick: handleOpen
  }
];
