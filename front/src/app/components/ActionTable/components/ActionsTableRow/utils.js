import i18next from 'i18next';

import { HEADER_IDS } from '../../constants';

import { ReactComponent as File } from '#assets/file.svg';
import { ReactComponent as Download } from '#assets/download-black.svg';
import IconButton from '#components/IconButton';
import StatusBadge from '#components/StatusBadge';
import { openNewWindow } from '#utils/window';
import { downloadFromURL } from '#utils/file';

import { FILE_STATUS_LABEL, STATUS_STYLES } from './constants';
import styles from './styles.module.scss';
import CommentButton from './components/CommentButton';

export const actionsTableRow = ({
  description,
  type,
  presentationDate,
  loadDate,
  extraDocumentUrl,
  pdfUrl,
  comments,
  fileId,
  onClickComment = () => null
}) => [
  {
    id: HEADER_IDS.COMMENTS,
    Component: CommentButton,
    comments,
    onClick: onClickComment,
    itemContainer: styles.iconContainer
  },
  {
    id: HEADER_IDS.PDF,
    Component: IconButton,
    child: pdfUrl ? <File /> : <Download />,
    hide: !pdfUrl && !extraDocumentUrl,
    label: i18next.t(pdfUrl ? 'Buttons:viewPDF' : 'Buttons:downloadDocument'),
    itemContainer: styles.iconContainer,
    containerClassName: styles.icon,
    onClick: pdfUrl ? () => openNewWindow(pdfUrl) : () => downloadFromURL(extraDocumentUrl, fileId)
  },
  {
    id: HEADER_IDS.DESCRIPTION,
    child: description,
    itemContainer: styles.description,
    className: styles.descriptionLabel
  },
  {
    id: HEADER_IDS.TYPE,
    Component: StatusBadge,
    value: type,
    statusStyles: STATUS_STYLES,
    statusLabel: FILE_STATUS_LABEL,
    hide: !type
  },
  {
    id: HEADER_IDS.PRESENTATION_DATE,
    child: presentationDate
  },
  {
    id: HEADER_IDS.LOAD_DATE,
    child: loadDate
  }
];
