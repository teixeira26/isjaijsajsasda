import i18next from 'i18next';

import RowOptions from '../../../RowOptions';
import { HEADERS_IDS } from '../../header';

import { ReactComponent as File } from '#assets/file.svg';
import IconButton from '#components/IconButton';
import StatusBadge from '#components/StatusBadge';
import { singleValue } from '#components/DataModal/utils';
import { openNewWindow } from '#utils/window';
import PartName from '#components/EvidenceTables/components/PartName';
import { getPartName } from '#components/EvidenceTables/utils';

import { EVIDENCE_STATUS_LABEL, STATUS_STYLES } from './constants';
import styles from './styles.module.scss';

const detailMapper = detail => ({
  mainTitle: i18next.t('DetailDataModal:title'),
  content: singleValue(detail)
});

export const getExtraEvidenceItems = ({
  type,
  detail,
  part,
  state,
  pdfUrl,
  setEvidenceData,
  onDelete,
  onEdit
}) => [
  {
    id: HEADERS_IDS.PDF,
    Component: IconButton,
    label: i18next.t('Buttons:viewPDF'),
    child: <File />,
    onClick: () => openNewWindow(pdfUrl),
    hide: !pdfUrl,
    itemContainer: styles.pdfIcon
  },
  {
    id: HEADERS_IDS.EVIDENCE_TYPE,
    child: type,
    className: styles.label
  },
  {
    id: HEADERS_IDS.DETAIL,
    child: detail,
    className: styles.longValue,
    onClickContainer: () => setEvidenceData(detailMapper(detail))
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
