import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { getTypeFilters } from '#constants/Filters/types';
import { queryBuilder } from '#models/query';
import { getAssignedCases, getFavouriteCases } from '#models/user';
import { useImportFile } from '#hooks/useImportFile';
import { useToggle } from '#hooks/useToggle';
import { useModal } from '#hooks/useModal';
import CasesActions from '#redux/LegalCases/actions';
import AuthActions from '#redux/Auth/actions';
import { MODALS } from '#redux/Modal/constants';
import { FILE_STATUS_FILTERS } from '#constants/Filters/FileStatus';
import { CASES_TYPES, COLLECTIONS } from '#constants/legalCases';
import LocalStorage from '#services/LocalStorageService';
import WorkspaceActions from '#redux/Workspace/actions';
import { getJurisdictionsFilters } from '#constants/Filters/jurisdictions';
import { usePusher } from '#hooks/usePusher';
import { INTERNAL_CODES, LEGAL_CASES_ERRORS } from '#redux/LegalCases/constants';

import { PAGE_SIZE, TIME_TO_REMOVE_QUERY } from './constants';
import { connectToPusherLeaveNoteEvent, getUnarchivedQuery } from './utils';
import { createJurisdictionOptions } from './components/PublicFileImportModal/components/JurisdictionSelect/utils';

export const useSelectedFile = () => {
  const [selectedFile, setSelectedFile] = useState('');

  useEffect(() => {
    if (selectedFile) {
      setTimeout(() => setSelectedFile(''), TIME_TO_REMOVE_QUERY);
    }
  }, [selectedFile]);

  return [selectedFile, setSelectedFile];
};

export const usePJNTable = () => {
  const dispatch = useDispatch();

  const [selectedFile, setSelectedFile] = useSelectedFile();

  const { currentUser, currentCredentials } = useSelector(state => state.auth);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { openModal: openChangeWorkspaceModal } = useModal(MODALS.CHANGE_WORKSPACE);
  const { openModal: openNewWorkspaceModal } = useModal(MODALS.NEW_WORKSPACE);
  const { openModal: openImportLimitModal } = useModal(MODALS.IMPORT_LIMIT);
  const { openModalWithData: openPJNDeleteFileModal } = useModal(MODALS.PJN_DELETE_FILE_MODAL);
  const handleLimitError = internalCode => {
    const { IMPORT_LIMIT } = LEGAL_CASES_ERRORS;
    if (internalCode === INTERNAL_CODES[IMPORT_LIMIT]) {
      openImportLimitModal();
    }
  };
  const { setFileToImport, cancelFileImport } = useImportFile(
    CasesActions.updateSelectedCase,
    handleLimitError
  );
  const { selectedCases, selectedCasesLoading } = useSelector(state => state.cases);

  const [currentFavouriteCases, setCurrentFavouriteCases] = useState(getFavouriteCases(currentUser));
  const { openModal: openPublicFileModal } = useModal(MODALS.ADD_PUBLIC_FILE);
  const [loadedFavourites, toggleLoadedFavourites] = useToggle();
  const jurisdictionOptions = useMemo(createJurisdictionOptions, []);
  const typeFilters = useMemo(
    () => getTypeFilters(getFavouriteCases(currentUser), getAssignedCases(selectedCases.result, currentUser)),
    [currentUser, selectedCases]
  );
  const { pusher } = usePusher();
  const pusherChannel = `workspace-${currentWorkspace?.id}`;

  const filters = useMemo(
    () => [typeFilters, FILE_STATUS_FILTERS, getJurisdictionsFilters(jurisdictionOptions)],
    [typeFilters, jurisdictionOptions]
  );

  const invitation = LocalStorage.getInvitationManager();

  useEffect(() => {
    if (currentUser) {
      connectToPusherLeaveNoteEvent(pusherChannel, dispatch, pusher);
      if (invitation) {
        dispatch(WorkspaceActions.getWorkspaceById(invitation.workspace, openChangeWorkspaceModal));
      }
      if (!loadedFavourites) {
        setCurrentFavouriteCases(getFavouriteCases(currentUser));
        toggleLoadedFavourites();
      }
    }
  }, [currentUser]);

  useEffect(() => {
    dispatch(AuthActions.getCredentials());

    const onNewWorkspace = LocalStorage.getNewWorkspace();
    if (onNewWorkspace) {
      openNewWorkspaceModal();
      LocalStorage.removeNewWorkspace();
    }
  }, []);

  const getFiles = ({ page, ...buildedQueries } = {}, onSuccess, favourites, assigned) => {
    dispatch(
      CasesActions.getCases(
        {
          filterByFavorites: favourites ? favourites : undefined,
          filterByAssigned: assigned ? assigned : undefined,
          limit: PAGE_SIZE,
          offset: Math.max(0, page - 1) * PAGE_SIZE,
          caseType: CASES_TYPES.PJN_FILE,
          ...queryBuilder({
            collection: COLLECTIONS.LEGAL_CASES,
            ...buildedQueries,
            ...getUnarchivedQuery()
          })
        },
        onSuccess
      )
    );
  };

  return {
    selectedCases: selectedCases.result,
    totalFiles: selectedCases.total,
    currentFavouriteCases,
    setCurrentFavouriteCases,
    setFileToImport,
    cancelFileImport,
    openPublicFileModal,
    openPJNDeleteFileModal,
    filters,
    getFiles,
    currentUser,
    currentCredentials,
    currentWorkspace,
    loading: selectedCasesLoading,
    selectedFile,
    setSelectedFile
  };
};
