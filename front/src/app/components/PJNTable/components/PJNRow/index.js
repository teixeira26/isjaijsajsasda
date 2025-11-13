import { arrayOf, bool, func, string } from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { push } from 'connected-react-router';
import { useEffect, useState, useMemo } from 'react';
import cn from 'classnames';

import CasesActions from '#redux/LegalCases/actions';
import Row from '#components/Row';
import { useFavouriteCases } from '#hooks/useFavouriteCases';
import { particularNotificationConfigPropType } from '#propTypes/notifications';
import { ROUTES } from '#constants/routes';
import { useDisableButtonWrapper } from '#hooks/useDisableButtonWrapper';
import { hasAssignmentPermissions, isAssignee } from '#models/user';
import { assigneesPropType, credentialsPropType } from '#propTypes/file';
import { isCollaborator } from '#models/workspace';
import { IMPORT_STATES_SHOWN } from '#constants/legalCases';
import FindAssignee from '#components/FileDetails/components/FileInformation/components/FindAssignee';
import FindCredential from '#components/FileDetails/components/FileInformation/components/FindCredential';
import { useFindModal } from '#components/FileDetails/components/FileInformation/hooks';

import { pjnRowItems } from './utils';
import styles from './styles.module.scss';

const PJNRow = ({
  id,
  number,
  jurisdiction,
  cover,
  lastAction,
  status,
  leaveNote,
  isImported,
  notesImported,
  actionsImported,
  importState,
  registerRow,
  importFile,
  cancelImport,
  tableRowClassName,
  lastActionPdfUrl,
  particularNotificationConfig,
  getFiles,
  currentFavouriteCases,
  setCurrentFavouriteCases,
  importedCases,
  credentials,
  assignees,
  fileNotFound,
  openDeleteFileModal,
  isPublic,
  ...rowProps
}) => {
  const currentUser = useSelector(state => state.auth.currentUser);
  const { areAllFavourites: isFavourite, setFavourite } = useFavouriteCases(
    [id],
    currentFavouriteCases,
    setCurrentFavouriteCases
  );
  const [error, setError] = useState(false);
  const dispatch = useDispatch();
  const isCompletelyImported =
    isImported && actionsImported && notesImported && (isPublic || importedCases.includes(id));
  const hasLeaveNotePermission = hasAssignmentPermissions(currentUser, credentials);
  const hasPermission = hasLeaveNotePermission || isAssignee(assignees, currentUser) || isPublic;
  const getFileDetail = useDisableButtonWrapper(() => {
    if (isCompletelyImported && hasPermission) {
      setError(false);
      dispatch(
        CasesActions.setAssigneesError({
          id,
          error: false
        })
      );
      dispatch(push(ROUTES.FILE_DETAILS.path.replace(':id', id)));
    } else {
      setError(true);
      dispatch(
        CasesActions.setAssigneesError({
          id,
          error: !isAssignee(assignees, currentUser) && isCompletelyImported
        })
      );
    }
  });

  useEffect(() => {
    registerRow(id);
  }, []);

  const importFileAction = useDisableButtonWrapper(() => importFile(id));
  const deleteFileAction = () => openDeleteFileModal({ id, getFiles });
  const cancelImportAction = useDisableButtonWrapper(() => cancelImport(id));
  const isAssigned = useMemo(() => isAssignee(assignees, currentUser), [currentUser, assignees]);

  const hasFilePermission = useMemo(() => {
    const hasPermissionToImport = !isCollaborator(currentUser?.role?.type);
    return (
      isPublic ||
      (isCompletelyImported && (hasPermissionToImport || isAssigned)) ||
      (IMPORT_STATES_SHOWN.includes(importState) && hasPermissionToImport)
    );
  }, [currentUser, assignees, importState, isCompletelyImported, isPublic]);

  const {
    setDisabled,
    findAssignee,
    findCredential,
    handleAssign,
    handleFindCredential,
    handleClickOutside
  } = useFindModal();

  const rowItems = pjnRowItems({
    assignees,
    credentials,
    number,
    onClickContainer: getFileDetail,
    jurisdiction,
    cover,
    isImported: isCompletelyImported,
    importState,
    lastAction,
    status,
    error,
    setError,
    leaveNote,
    setFavourite,
    isFavorite: isFavourite(),
    importFile: importFileAction,
    cancelImport: cancelImportAction,
    lastActionPdfUrl,
    id,
    particularNotificationConfig,
    getFiles,
    hasLeaveNotePermission,
    hasFilePermission,
    isAssigned,
    handleAssign,
    handleFindCredential,
    fileNotFound,
    deleteFileAction,
    isPublic
  });

  return (
    <>
      <Row
        id={id}
        rowItems={rowItems}
        dataRowId={number}
        tableRowClassName={cn(tableRowClassName, {
          [styles.importedRow]: isCompletelyImported && hasPermission
        })}
        {...rowProps}
      />
      <FindAssignee
        isOpen={findAssignee}
        setDisabled={setDisabled}
        onClose={handleClickOutside}
        hasPermission={false}
        assignees={assignees}
        onlyAssigneesSection
        containerClassName="-mt-6 -ml-10"
      />
      <FindCredential
        isOpen={findCredential}
        setDisabled={setDisabled}
        onClose={handleClickOutside}
        credentials={credentials}
        containerClassName="-mt-6 ml-52"
      />
    </>
  );
};

PJNRow.propTypes = {
  actionsImported: bool,
  assignees: assigneesPropType,
  cancelImport: func,
  cover: string,
  credentials: credentialsPropType,
  currentFavouriteCases: arrayOf(string),
  fileNotFound: bool,
  getFiles: func,
  id: string,
  importedCases: arrayOf(string),
  importFile: func,
  importState: string,
  isFavorite: bool,
  isImported: bool,
  isPublic: bool,
  itemClassName: string,
  jurisdiction: string,
  lastAction: string,
  lastActionPdfUrl: string,
  leaveNote: bool,
  noFilters: bool,
  notesImported: bool,
  number: string,
  openDeleteFileModal: func,
  particularNotificationConfig: particularNotificationConfigPropType,
  registerRow: func,
  setCurrentFavouriteCases: func,
  status: string,
  tableRowClassName: string
};

export default PJNRow;
