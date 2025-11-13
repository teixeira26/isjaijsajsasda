import i18next from 'i18next';
import { isEmptyObject } from '@Zerf-dev/utils';

import RowOptions from '../../../RowOptions';
import { HEADERS_IDS } from '../../header';

import { ReactComponent as File } from '#assets/file.svg';
import { ReactComponent as Credential } from '#assets/credential.svg';
import IconButton from '#components/IconButton';
import StatusBadge from '#components/StatusBadge';
import { openNewWindow } from '#utils/window';
import { arrayValue, singleValue } from '#components/DataModal/utils';
import { removeEmptyValues } from '#utils/object';
import { getPartName } from '#components/EvidenceTables/utils';
import PartName from '#components/EvidenceTables/components/PartName';

import { EVIDENCE_STATUS_LABEL, STATUS_STYLES } from './constants';
import styles from './styles.module.scss';

const expertDataMapper = expertData => ({
  mainTitle: i18next.t('ExpertDataModal:title'),
  content: arrayValue(expertData, 'ExpertDataModal')
});

const pointsDataMapper = points => ({
  mainTitle: i18next.t('PointsDataModal:title'),
  content: singleValue(points)
});

export const getExpertReportItems = ({
  points,
  type,
  part,
  state,
  pdfUrl,
  expertiseObjection,
  expertData,
  setEvidenceData,
  onDelete,
  onEdit
}) => [
  {
    id: HEADERS_IDS.EXPERT_REPORT,
    Component: IconButton,
    label: i18next.t('Buttons:viewPDF'),
    child: <File />,
    onClick: () => openNewWindow(pdfUrl),
    hide: !pdfUrl
  },
  {
    id: HEADERS_IDS.EXPERTISE_OBJECTION,
    Component: IconButton,
    label: i18next.t('Buttons:viewPDF'),
    child: <File />,
    onClick: () => openNewWindow(expertiseObjection),
    hide: !expertiseObjection
  },
  {
    id: HEADERS_IDS.EXPERT_POINTS,
    child: points,
    className: styles.longValue,
    onClickContainer: () => setEvidenceData(pointsDataMapper(points))
  },
  {
    id: HEADERS_IDS.TYPE,
    child: type,
    className: styles.label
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
    id: HEADERS_IDS.EXPERT_DATA,
    Component: IconButton,
    label: i18next.t('Buttons:viewData'),
    onClick: () => setEvidenceData(expertDataMapper(expertData)),
    child: <Credential />,
    hide: !expertData || isEmptyObject(removeEmptyValues(expertData))
  },
  {
    id: HEADERS_IDS.OPTIONS,
    Component: RowOptions,
    onDelete,
    onEdit
  }
];
