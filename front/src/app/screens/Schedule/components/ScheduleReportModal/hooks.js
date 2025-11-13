import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { startOfDay } from 'date-fns';

import { currentDate } from '#utils/date';
import TasksActions from '#redux/Tasks/actions';
import { queryBuilder } from '#models/query';
import { COLLECTIONS } from '#constants/legalCases';
import { useDefinePDFFonts } from '#hooks/useDefinePDFFonts';
import { useUnmount } from '#hooks/useUnmount';

import { FIELDS, MODE_TO_QUERY, VALIDATE_MODE } from './constants';
import { getRangeOptions, getWeek } from './utils';

export const useScheduleReport = ({ getTasks }) => {
  useDefinePDFFonts();
  const options = getRangeOptions();
  const tasks = useSelector(state => state.tasks.workspaceTasks);
  const dispatch = useDispatch();

  const {
    register,
    setValue,
    watch,
    reset,
    getValues,
    handleSubmit,
    clearErrors,
    control,
    formState: { errors }
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      [FIELDS.REPORT_RANGE]: options[0].value,
      [FIELDS.DATES]: getWeek(startOfDay(currentDate()))
    }
  });

  const onSelectWeek = handleSelectOption => day => handleSelectOption(getWeek(day));
  const dates = watch(FIELDS.DATES);
  const reportRange = watch(FIELDS.REPORT_RANGE);

  useEffect(() => {
    if (VALIDATE_MODE[reportRange](dates)) {
      dispatch(
        TasksActions.getWorkspaceTasks(
          queryBuilder({
            collection: COLLECTIONS.TASKS,
            searchQuery: { startDate: MODE_TO_QUERY[reportRange](dates) }
          })
        )
      );
    }
  }, [reportRange, dates]);

  useUnmount(getTasks);

  return {
    options,
    dates,
    reportRange,
    events: tasks,
    register,
    setValue,
    getValues,
    watch,
    reset,
    control,
    clearErrors,
    handleSubmit,
    errors,
    onSelectWeek
  };
};
