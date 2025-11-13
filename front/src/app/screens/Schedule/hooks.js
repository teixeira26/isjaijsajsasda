import i18next from 'i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useState, useMemo, useEffect } from 'react';

import TasksActions from '#redux/Tasks/actions';
import CasesActions from '#redux/LegalCases/actions';
import { ReactComponent as Calendar } from '#assets/calendar-image.svg';
import { STATUS } from '#constants/tasks';
import { useModal } from '#hooks/useModal';
import { useMount } from '#hooks/useMount';
import { currentDate } from '#utils/date';
import eventActions from '#redux/Events/actions';
import { MODALS } from '#redux/Modal/constants';
import { MODAL_MODE } from '#constants/modal';
import { queryBuilder } from '#models/query';
import { COLLECTIONS } from '#constants/legalCases';
import { useQuery } from '#utils/query';
import { filterByName } from '#components/FileDetails/components/FileInformation/components/SearchList/utils';

import { getConfirmDeleteButtons, getFilters, searchLegalCase } from './utils';

export const useDeleteEvent = () => {
  const dispatch = useDispatch();
  const { closeModal: closeResultModal, modalData } = useModal(MODALS.RESULT_MODAL);
  const { eventId } = modalData;

  const onConfirmDelete = () => {
    dispatch(eventActions.deleteEvent(eventId));
    closeResultModal();
  };

  return {
    resultModalProps: {
      Icon: Calendar,
      message: i18next.t('Event:confirmDelete'),
      buttons: getConfirmDeleteButtons({ onCancel: closeResultModal, onConfirmDelete })
    }
  };
};

export const useSchedule = () => {
  const dispatch = useDispatch();
  const urlQuery = useQuery();

  const { openModal, openModalWithData } = useModal(MODALS.TASK_MODAL);

  const tasks = useSelector(state => state.tasks.workspaceTasks);
  const members = useSelector(state => state.workspaces.membersOfWorkspace);
  const { importedCases } = useSelector(state => state.cases);

  const [defaultDate, setDefaultDate] = useState(currentDate());
  const [assigneeSearchValue, setAssigneeSearchValue] = useState('');
  const [caseSearchValue, setCaseSearchValue] = useState('');
  const [assignees, setAssignees] = useState([]);
  const [cases, setCases] = useState([]);

  const openedTaskId = urlQuery.get('task');
  const openedTask = useMemo(() => tasks.find(task => task.id === openedTaskId), [tasks, openedTaskId]);

  const resetSearches = () => {
    setAssigneeSearchValue('');
    setCaseSearchValue('');
  };

  useMount(() => {
    dispatch(CasesActions.getImportedCases());
    dispatch(TasksActions.getWorkspaceTasks());
  });

  useEffect(() => {
    if (openedTask) {
      openModalWithData({
        mode: MODAL_MODE.EDIT,
        task: openedTask
      });
    }
  }, [openedTask]);

  const getFiles = (query = {}) =>
    dispatch(
      TasksActions.getWorkspaceTasks({
        ...queryBuilder({
          collection: COLLECTIONS.TASKS,
          ...query
        })
      })
    );

  const workspaceMembers = useMemo(() => members.filter(({ isInvitation }) => !isInvitation), [members]);

  useEffect(() => {
    setAssignees(workspaceMembers);
  }, [workspaceMembers]);

  useEffect(() => {
    setCases(importedCases);
  }, [importedCases]);

  useEffect(() => {
    setCases(caseSearchValue ? searchLegalCase(importedCases, caseSearchValue?.split(' ')) : importedCases);
  }, [caseSearchValue]);

  useEffect(
    () =>
      setAssignees(
        assigneeSearchValue
          ? filterByName(workspaceMembers, assigneeSearchValue?.split(' '))
          : workspaceMembers
      ),
    [assigneeSearchValue]
  );

  const filters = useMemo(
    () =>
      getFilters({
        importedCases: cases,
        assignees,
        assigneeSearchValue,
        setAssigneeSearchValue,
        caseSearchValue,
        setCaseSearchValue
      }),
    [cases, assignees]
  );

  const [status, setStatus] = useState(null);

  const createTask = () => {
    setStatus(STATUS.PENDING);
    openModal();
  };

  const onSelectTask = task => {
    openModalWithData({
      mode: MODAL_MODE.EDIT,
      task
    });
  };

  const onNavigate = date => setDefaultDate(date);

  return {
    status,
    tasks,
    filters,
    defaultDate,
    resetSearches,
    getFiles,
    onSelectTask,
    onNavigate,
    createTask
  };
};
