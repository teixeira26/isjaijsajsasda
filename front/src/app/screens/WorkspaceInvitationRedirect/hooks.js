import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addDays, isBefore } from '@Zerf-dev/utils';

import { useRedirect } from '#hooks/useRedirect';
import { useQuery } from '#utils/query';
import LocalStorage from '#services/LocalStorageService';
import { ROUTES } from '#constants/routes';
import { useMount } from '#hooks/useMount';
import WorkspaceActions from '#redux/Workspace/actions';
import { currentDate } from '#utils/date';

export const useWorkspaceInvitationRedirect = () => {
  const dispatch = useDispatch();
  const handleRedirect = useRedirect();
  const [expired, setExpired] = useState(false);
  const { currentInviteId } = useSelector(state => state.workspaces);
  const redirectToLogin = handleRedirect(ROUTES.LOGIN.path);
  const query = useQuery();
  const workspace = query.get('workspace');
  const inviteId = query.get('inviteId');

  useMount(() => {
    dispatch(WorkspaceActions.getInviteIdOfWorkspace(workspace, inviteId));
  });

  useEffect(() => {
    if (currentInviteId) {
      if (isBefore(currentDate(), addDays(currentInviteId.createdAt, 1))) {
        LocalStorage.setInvitationManager({ workspace, inviteId });
        redirectToLogin();
      } else {
        dispatch(WorkspaceActions.deleteInvitation({ workspace, inviteId }));
        setExpired(true);
      }
    }
  }, [workspace, inviteId, currentInviteId]);

  return expired;
};
