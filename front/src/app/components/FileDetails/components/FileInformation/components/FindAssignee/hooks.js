import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import WorkspaceActions from '#redux/Workspace/actions';

import { getSections } from './utils';

export const useFindAssignee = ({ onClose, assignees, legalCaseId, onlyAssigneesSection }) => {
  const dispatch = useDispatch();
  const { membersOfWorkspace: workspaceMembers, currentWorkspace } = useSelector(state => state.workspaces);
  const currentUser = useSelector(state => state.auth.currentUser);
  const notAssignees = useMemo(
    () =>
      workspaceMembers.filter(
        ({ id, isInvitation }) => !isInvitation && !assignees?.some(({ id: assigneeId }) => assigneeId === id)
      ),
    [workspaceMembers, assignees]
  );

  const onSuccess = () => {
    onClose?.();
  };

  const deleteAssignee = assigneeId => {
    dispatch(WorkspaceActions.unassignUser({ legalCaseId, assigneeId }, onSuccess));
  };

  const addAssignee = assigneeId => {
    dispatch(
      WorkspaceActions.assignUser({ legalCaseId, assigneeId }, onSuccess, currentUser, currentWorkspace)
    );
  };

  const sections = useMemo(
    () =>
      getSections({
        assignees,
        notAssignees,
        deleteAssignee,
        addAssignee,
        onlyAssigneesSection
      }),
    [assignees, notAssignees, onlyAssigneesSection]
  );

  return {
    sections
  };
};
