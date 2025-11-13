import i18next from 'i18next';

import { HEADERS_IDS } from '../../header';

import { ReactComponent as File } from '#assets/file.svg';
import IconButton from '#components/IconButton';
import Credentials from '#components/FileDetails/components/FileInformation/components/Credentials';
import AssigneesColumn from '#components/AssigneesColumn';
import { openNewWindow } from '#utils/window';

export const getCardRowItems = ({
  date,
  number,
  cover,
  assignees,
  handleAssign,
  credentials,
  handleFindCredential,
  pdfUrl
}) => [
  {
    id: HEADERS_IDS.NOTIFICATION_DATE,
    child: date
  },
  {
    id: HEADERS_IDS.ASSIGNEES,
    Component: AssigneesColumn,
    assignees,
    isImported: true,
    handleAssign
  },
  {
    id: HEADERS_IDS.FILE_NUMBER,
    child: number,
    itemContainer: 'text-primary-300 text-base font-semibold leading-5'
  },
  {
    id: HEADERS_IDS.CREDENTIALS,
    Component: Credentials,
    credentials,
    onClick: handleFindCredential
  },
  {
    id: HEADERS_IDS.COVER,
    child: cover,
    className: 'line-clamp-2',
    itemContainer: 'flex flex-row justify-center'
  },
  {
    id: HEADERS_IDS.PDF,
    Component: IconButton,
    label: i18next.t('Buttons:viewPDF'),
    itemContainer: 'flex flex-row justify-center p-0',
    child: <File />,
    onClick: () => openNewWindow(pdfUrl),
    hide: !pdfUrl
  }
];
