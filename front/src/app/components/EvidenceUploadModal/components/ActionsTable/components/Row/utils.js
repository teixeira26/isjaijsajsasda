import i18next from 'i18next';

import { HEADER_IDS } from '../../header';

import { ReactComponent as File } from '#assets/file.svg';
import { ReactComponent as Download } from '#assets/download-black.svg';
import IconButton from '#components/IconButton';
import { CHECKMARK_TYPE } from '#components/Checkmark/constants';
import Checkmark from '#components/Checkmark';
import { openNewWindow } from '#utils/window';
import { downloadFromURL } from '#utils/file';

import styles from './styles.module.scss';

export const actionsTableRow = ({
  description,
  presentationDate,
  loadDate,
  pdfUrl,
  extraDocumentUrl,
  rowIsSelected,
  isDigitalDocument,
  onClickCheckbox,
  fileId
}) => [
  {
    id: HEADER_IDS.PDF,
    Component: IconButton,
    child: isDigitalDocument ? <Download /> : <File />,
    hide: isDigitalDocument ? !extraDocumentUrl : !pdfUrl,
    label: i18next.t(isDigitalDocument ? 'Buttons:download' : 'Buttons:viewPDF'),
    className: styles.icon,
    onClick: isDigitalDocument ? () => downloadFromURL(extraDocumentUrl, fileId) : () => openNewWindow(pdfUrl)
  },
  {
    id: HEADER_IDS.DESCRIPTION,
    child: description,
    itemContainer: styles.description,
    className: styles.descriptionLabel
  },
  {
    id: HEADER_IDS.PRESENTATION_DATE,
    child: presentationDate
  },
  {
    id: HEADER_IDS.LOAD_DATE,
    child: loadDate
  },
  {
    id: HEADER_IDS.OPTIONS,
    Component: IconButton,
    onClick: onClickCheckbox,
    label: i18next.t(`Buttons:${rowIsSelected ? 'selected' : 'select'}`),
    child: <Checkmark isSelected={rowIsSelected} type={CHECKMARK_TYPE.CIRCLE} />
  }
];
