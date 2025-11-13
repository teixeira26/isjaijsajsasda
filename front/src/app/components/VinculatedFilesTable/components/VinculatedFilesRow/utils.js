import { HEADER_IDS } from '../../constants';
import Import from '../Import';

import StatusBadge from '#components/StatusBadge';
import { FILE_STATUS_LABEL, STATUS_STYLES } from '#components/PJNTable/components/PJNRow/constants';
import LastAction from '#components/PJNTable/components/PJNRow/components/LastAction';

import styles from './styles.module.scss';

export const associatedItems = ({
  dependence,
  cover,
  status,
  lastAction,
  file,
  isImported,
  importFile = () => null,
  cancelImport = () => null,
  importState,
  onClickContainer = () => null,
  error,
  setError = () => null,
  lastActionPdfUrl
}) => [
  {
    id: HEADER_IDS.FILE,
    child: file,
    className: styles.file,
    onClickContainer
  },
  {
    id: HEADER_IDS.DEPENDENCE,
    child: dependence,
    className: styles.longValues,
    itemContainer: styles.longValuesContainer,
    onClickContainer
  },
  {
    id: HEADER_IDS.COVER,
    child: cover,
    className: styles.longValues,
    itemContainer: styles.longValuesContainer,
    onClickContainer
  },
  {
    id: HEADER_IDS.LAST_ACTION,
    Component: LastAction,
    isImported,
    lastAction,
    itemContainer: styles.lastAction,
    lastActionPdfUrl
  },
  {
    id: HEADER_IDS.STATUS,
    Component: StatusBadge,
    value: status,
    statusStyles: STATUS_STYLES,
    statusLabel: FILE_STATUS_LABEL,
    onClickContainer
  },
  {
    id: HEADER_IDS.IMPORT,
    Component: Import,
    isImported,
    importFile,
    cancelImport,
    importState,
    error,
    setError,
    itemContainer: styles.itemContainer,
    tooltipContainer: styles.tooltipContainer
  }
];
