import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';

import { useToggle } from '#hooks/useToggle';
import legalCasesActions from '#redux/LegalCases/actions';
import NotificationsActions from '#redux/Notifications/actions';
import { useDisableButtonWrapper } from '#hooks/useDisableButtonWrapper';
import MixpanelService from '#services/MixpanelService';
import { MIXPANEL_EVENTS } from '#constants/mixpanel';
import WorkspaceActions from '#redux/Workspace/actions';

export const useImport = ({ fileId }) => {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const leaveNoteCases = currentWorkspace?.leaveNoteCases || [];
  const [isActiveNote, setActiveNote] = useToggle(leaveNoteCases.includes(fileId));
  const addNoteFunction = useDisableButtonWrapper(() => {
    dispatch(WorkspaceActions.addLeaveNote(fileId));
    dispatch(legalCasesActions.leaveNote(fileId));
    if (!isActiveNote) {
      MixpanelService.track(MIXPANEL_EVENTS.LEAVE_NOTE, {
        userId: currentUser?.id,
        userSurname: currentUser?.surname,
        userEmail: currentUser?.email,
        workspaceId: currentUser?.workspace,
        workspaceName: currentWorkspace?.name
      });
    }
  });

  useEffect(() => {
    if (isActiveNote ? !leaveNoteCases.includes(fileId) : leaveNoteCases.includes(fileId)) {
      setActiveNote();
    }
  }, [leaveNoteCases]);

  return { isActiveNote, addNoteFunction };
};

export const useConfigurateNotifications = ({
  fileNumber,
  fileId,
  isFavorite,
  particularNotificationConfig,
  getFiles
}) => {
  const dispatch = useDispatch();

  const setFileToConfigurate = () =>
    dispatch(
      NotificationsActions.configurateFileNotifications({
        fileNumber,
        fileId,
        particularNotificationConfig,
        getFiles,
        isFavorite
      })
    );

  return {
    setFileToConfigurate
  };
};
