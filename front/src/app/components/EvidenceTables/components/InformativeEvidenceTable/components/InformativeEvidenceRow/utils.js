import i18next from 'i18next';

import RowOptions from '../../../RowOptions';
import { HEADERS_IDS } from '../../header';

import { ReactComponent as File } from '#assets/file.svg';
import IconButton from '#components/IconButton';
import StatusBadge from '#components/StatusBadge';
import { openNewWindow } from '#utils/window';
import { singleValue } from '#components/DataModal/utils';
import { getPartName } from '#components/EvidenceTables/utils';
import PartName from '#components/EvidenceTables/components/PartName';

import { EVIDENCE_STATUS_LABEL, STATUS_STYLES } from './constants';
import styles from './styles.module.scss';

export const orderMapper = order => ({
  mainTitle: i18next.t('OrderDataModal:title'),
  content: singleValue(order)
});

export const getInformativeEvidenceItems = ({
  addressee,
  order,
  part,
  state,
  pdfUrl,
  bodyPdfUrl,
  setEvidenceData,
  onDelete,
  onEdit
}) => [
  {
    id: HEADERS_IDS.RESPONSE,
    Component: IconButton,
    label: i18next.t('Buttons:viewPDF'),
    child: <File />,
    onClick: () => openNewWindow(pdfUrl),
    hide: !pdfUrl
  },
  {
    id: HEADERS_IDS.JUDICIAL_OFFICE_BODY,
    Component: IconButton,
    label: i18next.t('Buttons:viewPDF'),
    child: <File />,
    onClick: () => openNewWindow(bodyPdfUrl),
    hide: !bodyPdfUrl
  },
  {
    id: HEADERS_IDS.JUDICIAL_OFFICE,
    child: addressee,
    className: styles.label
  },
  {
    id: HEADERS_IDS.REQUEST,
    child: order,
    className: styles.longValue,
    onClickContainer: () => setEvidenceData(orderMapper(order))
  },
  {
    id: HEADERS_IDS.PART,
    Component: PartName,
    name: getPartName(part)
  },
  {
    id: HEADERS_IDS.STATUS,
    Component: StatusBadge,
    value: state,
    statusStyles: STATUS_STYLES,
    statusLabel: EVIDENCE_STATUS_LABEL,
    hide: !state
  },
  {
    id: HEADERS_IDS.OPTIONS,
    Component: RowOptions,
    onDelete,
    onEdit
  }
];
