import i18next from 'i18next';

import { HEADER_IDS } from '../PJNHeader/constants';

import { ReactComponent as Star } from '#assets/star.svg';
import { ReactComponent as StarActive } from '#assets/active-favorite.svg';
import IconButton from '#components/IconButton';
import StatusBadge from '#components/StatusBadge';
import { getJurisdictionName } from '#constants/pjn/files';
import Credentials from '#components/FileDetails/components/FileInformation/components/Credentials';
import AssigneesColumn from '#components/AssigneesColumn';

import LastAction from './components/LastAction';
import Import from './components/Import';
import { FILE_STATUS_LABEL, STATUS_STYLES } from './constants';
import styles from './styles.module.scss';

const getFavoriteProps = isFavorite =>
  isFavorite
    ? { label: i18next.t('Buttons:favorite'), child: <StarActive /> }
    : { label: i18next.t('Buttons:notFavorite'), child: <Star /> };

export const pjnRowItems = ({
  assignees,
  credentials,
  number,
  onClickContainer = () => null,
  jurisdiction,
  cover,
  isImported,
  importState,
  isPublic,
  leaveNote,
  lastAction,
  status,
  error,
  setError,
  getFiles,
  id,
  isFavorite,
  particularNotificationConfig,
  setFavourite = () => null,
  lastActionPdfUrl,
  importFile = () => null,
  cancelImport = () => null,
  hasFilePermission,
  hasLeaveNotePermission,
  isAssigned,
  handleAssign,
  handleFindCredential,
  fileNotFound,
  deleteFileAction = () => null
}) => [
  {
    id: HEADER_IDS.FAVORITE,
    Component: IconButton,
    onClick: setFavourite,
    ...getFavoriteProps(isFavorite),
    itemContainer: styles.favoriteButton
  },
  {
    id: HEADER_IDS.ASSIGNEES,
    Component: AssigneesColumn,
    assignees,
    isImported,
    fileId: id,
    handleAssign
  },
  {
    id: HEADER_IDS.NUMBER,
    child: number,
    onClickContainer,
    itemContainer: styles.number
  },
  {
    id: HEADER_IDS.CREDENTIALS,
    Component: Credentials,
    credentials,
    onClick: handleFindCredential
  },
  {
    id: HEADER_IDS.JURISDICTION,
    child: getJurisdictionName(jurisdiction),
    onClickContainer,
    className: styles.longValues,
    itemContainer: styles.longValuesContainer
  },
  {
    id: HEADER_IDS.COVER,
    title: cover,
    child: cover,
    onClickContainer,
    className: styles.longValues,
    itemContainer: styles.longValuesContainer
  },
  {
    id: HEADER_IDS.STATUS,
    Component: StatusBadge,
    value: status,
    statusStyles: STATUS_STYLES,
    statusLabel: FILE_STATUS_LABEL,
    itemContainer: styles.status
  },
  {
    id: HEADER_IDS.LAST_ACTION,
    Component: LastAction,
    isImported,
    lastAction,
    itemContainer: styles.lastAction,
    lastActionPdfUrl,
    hasFilePermission
  },
  {
    id: HEADER_IDS.ACTIONS,
    Component: Import,
    error,
    isImported,
    importState,
    setError,
    importFile,
    cancelImport,
    isPublic,
    itemContainer: styles.actions,
    tooltipContainer: '-left-6 bottom-4 w-56',
    leaveNote,
    fileId: id,
    fileNumber: number,
    particularNotificationConfig,
    getFiles,
    isFavorite,
    hasFilePermission,
    hasLeaveNotePermission,
    isAssigned,
    fileNotFound,
    deleteFileAction
  }
];
