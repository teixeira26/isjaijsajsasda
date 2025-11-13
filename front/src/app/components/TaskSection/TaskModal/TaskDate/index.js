import { func, shape, string } from 'prop-types';
import { useMemo } from 'react';
import { dateToTime } from '@Zerf-dev/utils';
import cn from 'classnames';

import { ReactComponent as Calendar } from '#assets/calendar.svg';
import { useDropDown } from '#hooks/useDropDown';
import Label from '#components/Label';
import { useHover } from '#hooks/useHover';
import { buildDateDDMM, modifyTime, parseDate } from '#utils/date';
import DatePicker from '#components/DatePicker';
import { MODE } from '#components/DatePicker/constants';
import TimeInput from '#components/TimeInput';

import { getComponents, getNames } from './utils';

function TaskDate({ name, setValue, watch, getValues, tooltip, formState }) {
  const error = useMemo(() => formState?.errors?.[name]?.message, [formState]);

  const [isShown, setIsShown] = useHover();

  const names = getNames(name);

  const { date, time } = useMemo(
    () => ({
      date: buildDateDDMM(getValues(names.date)),
      time: dateToTime(getValues(names.time))
    }),
    Object.values(watch(name))
  );

  const { isOpen: isDateOpen, handleOpen: openDate, dropDownRef: dateRef } = useDropDown();
  const { isOpen: isTimeOpen, handleOpen: openTime, dropDownRef: timeRef } = useDropDown();

  return (
    <div className="flex flex-col">
      <div
        className={cn(
          'relative flex h-8 w-auto min-w-40 flex-row items-center justify-center gap-2 px-2 hover:cursor-pointer hover:rounded-md hover:bg-white hover:shadow-md',
          error && 'rounded-md border border-danger-300 bg-white'
        )}
        onMouseEnter={setIsShown(true)}
        onMouseLeave={setIsShown(false)}>
        <Calendar />
        {getComponents({ date, time, openDate, openTime, isDateOpen, isTimeOpen }).map(
          ({ label, onClick, isOpen, errorClassName }) =>
            onClick ? (
              <span
                key={label}
                onClick={onClick}
                className={cn('mt-px cursor-pointer', error && errorClassName, {
                  'font-bold text-primary-300': isOpen
                })}>
                {label}
              </span>
            ) : (
              <div key={label} className="h-0.5 w-1 bg-neutral-400" />
            )
        )}
        {isDateOpen && (
          <div className="absolute left-0 top-10 z-10" ref={dateRef}>
            <DatePicker
              className="h-80 w-64 rounded-md bg-white shadow-md"
              mode={MODE.SINGLE}
              value={getValues(names.date)}
              setValue={value => {
                setValue(names.date, value);
                openDate();
              }}
            />
          </div>
        )}
        {isTimeOpen && (
          <div className="absolute left-0 top-10 z-10 rounded-md bg-white shadow-md" ref={timeRef}>
            <TimeInput
              value={parseDate(getValues(names.time))}
              setValue={value => setValue(names.time, modifyTime(getValues(names.time), value))}
            />
          </div>
        )}
        <Label isShown={isShown} className="left-1/2" label={tooltip} />
      </div>
      {error && <span className="absolute bottom-0 w-full text-danger-300">{error}</span>}
    </div>
  );
}

TaskDate.propTypes = {
  formState: shape({}),
  getValues: func,
  name: string,
  setValue: func,
  tooltip: string,
  watch: func
};

export default TaskDate;
