import i18next from 'i18next';

import { HEADERS_IDS } from '../../header';
import RowOptions from '../../../RowOptions';

import { ReactComponent as File } from '#assets/file.svg';
import IconButton from '#components/IconButton';
import { singleValue } from '#components/DataModal/utils';
import { openNewWindow } from '#utils/window';
import { getPartName } from '#components/EvidenceTables/utils';
import PartName from '#components/EvidenceTables/components/PartName';

import styles from './styles.module.scss';

const detailMapper = detail => ({
  mainTitle: i18next.t('DetailDataModal:title'),
  content: singleValue(detail)
});

export const getDocumentaryEvidenceItems = ({ detail, part, pdfUrl, setEvidenceData, onDelete, onEdit }) => [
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
    id: HEADERS_IDS.OPTIONS,
    Component: RowOptions,
    onDelete,
    onEdit
  }
];
