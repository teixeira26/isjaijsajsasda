import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import legalCasesActions from '#redux/LegalCases/actions';
import { IMPORT_EVENTS_TO_BIND, IMPORT_STATES, SUCCESS_TIMEOUT } from '#constants/legalCases';
import MixpanelService from '#services/MixpanelService';
import { MIXPANEL_EVENTS } from '#constants/mixpanel';
import { currentDate } from '#utils/date';
import WorkspaceActions from '#redux/Workspace/actions';

import { usePusher } from './usePusher';

export const useImportFile = (legalCaseUpdateAction, onImportFailure) => {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { importCase, importCaseError, importCaseLoading } = useSelector(state => state.cases);
  const { pusher } = usePusher();
  const pusherChannel = `workspace-${currentUser?.workspace}`;

  const updateFileState = (fileToImport, importState) => {
    dispatch(legalCaseUpdateAction({ id: fileToImport.id, importState }));
  };

  const handleImportFailure = (fileToImport, internalCode) => {
    updateFileState(fileToImport, IMPORT_STATES.FAILED);
    onImportFailure?.(internalCode);
  };

  const setFileToImport = fileToImport => {
    updateFileState(fileToImport, IMPORT_STATES.SCHEDULED);
    dispatch(legalCasesActions.importCase(fileToImport, error => handleImportFailure(fileToImport, error)));
  };

  const cancelFileImport = fileToImport => updateFileState(fileToImport, IMPORT_STATES.PENDING);

  const setToImported = (pjnFile, lastActionPdfUrl, assignees) => {
    dispatch(
      legalCasesActions.getImportedCases((_, response) =>
        MixpanelService.track(MIXPANEL_EVENTS.FILE_IMPORTED, {
          importTimestamp: currentDate().toString(),
          userId: currentUser?.id,
          userSurname: currentUser?.surname,
          userEmail: currentUser?.email,
          workspaceId: currentUser?.workspace,
          workspaceName: currentWorkspace?.name,
          firstImportedCase: response?.data?.length === 1
        })
      )
    );
    setTimeout(() => {
      dispatch(
        legalCaseUpdateAction({
          id: pjnFile,
          importState: IMPORT_STATES.IMPORTED,
          isImported: true,
          notesImported: true,
          actionsImported: true,
          lastActionPdfUrl,
          assignees
        })
      );
      dispatch(WorkspaceActions.getCurrentWorkspace(null, false));
    }, SUCCESS_TIMEOUT);
  };

  // eslint-disable-next-line consistent-return
  useEffect(() => {
    if (currentUser) {
      const channel = pusher.subscribe(pusherChannel);
      IMPORT_EVENTS_TO_BIND.forEach(({ event, shouldSetToImported, importState }) => {
        channel.bind(event, data => {
          dispatch(
            legalCaseUpdateAction({
              id: data.pjnFile,
              importState,
              fileNotFound: data.fileNotFound
            })
          );
          if (shouldSetToImported) {
            setToImported(data.pjnFile, data.lastActionPdfUrl, data.assignees);
          }
        });
      });

      return () => pusher.unsubscribe(pusherChannel);
    }
  }, [currentUser, pusher.connection.state]);

  return {
    setFileToImport,
    cancelFileImport,
    success: !!importCase,
    loading: importCaseLoading,
    error: !!importCaseError
  };
};
