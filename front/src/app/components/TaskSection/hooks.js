import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';
import { useMemo, useEffect, useState } from 'react';

import TasksActions from '#redux/Tasks/actions';
import { buildSearchQuery, queryBuilder } from '#models/query';
import { COLLECTIONS } from '#constants/legalCases';
import { getAssignedCases } from '#models/user';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import { MODAL_MODE } from '#constants/modal';
import { usePusher } from '#hooks/usePusher';
import { buildFilterQuery } from '#components/FilterButton/utils';

import { connectToPusherUpdateTaskEvent, getFilters } from './utils';

export const useTasks = file => {
  const dispatch = useDispatch();
  const legalCaseId = useParams()?.id;
  const { selectedTasks, taskLoading } = useSelector(state => state.tasks);
  const { currentUser } = useSelector(state => state.auth);
  const { openModal, openModalWithData } = useModal(MODALS.TASK_MODAL);

  const filters = useMemo(
    () => getFilters(getAssignedCases(selectedTasks, currentUser)),
    [selectedTasks, currentUser]
  );

  const getFiles = (query = {}) =>
    dispatch(
      TasksActions.getTasks({
        legalCaseId,
        ...queryBuilder({
          collection: COLLECTIONS.TASKS,
          ...query
        })
      })
    );

  const onSuccess = () => {
    dispatch(TasksActions.getTasks({ legalCaseId }));
  };

  const [status, setStatus] = useState(null);
  const [legalCase, setLegalCase] = useState(null);

  const createTask = taskStatus => {
    setStatus(taskStatus);
    setLegalCase({ id: legalCaseId, ...file });
    openModal();
  };

  const deleteTask = taskId => {
    dispatch(TasksActions.deleteTask(taskId, onSuccess));
  };

  const editTask = task => {
    openModalWithData({
      mode: MODAL_MODE.EDIT,
      task
    });
  };

  return {
    filters,
    tasks: selectedTasks,
    getFiles,
    createTask,
    deleteTask,
    editTask,
    status,
    legalCase,
    loading: taskLoading
  };
};

export const useTaskPusher = (filterValues, searchValue, searchValues) => {
  const dispatch = useDispatch();
  const legalCaseId = useParams()?.id;
  const { pusher } = usePusher();
  const { currentUser } = useSelector(state => state.auth);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const pusherChannel = `workspace-${currentWorkspace?.id}`;

  useEffect(() => {
    if (currentUser) {
      const query = {
        filterQuery: buildFilterQuery(filterValues),
        searchQuery: searchValue && buildSearchQuery(searchValues?.values, searchValue)
      };
      connectToPusherUpdateTaskEvent(pusherChannel, pusher, () =>
        dispatch(
          TasksActions.getTasks({
            legalCaseId,
            ...queryBuilder({
              collection: COLLECTIONS.TASKS,
              ...query
            })
          })
        )
      );
    }
  }, [currentUser, filterValues, searchValue]);
};
