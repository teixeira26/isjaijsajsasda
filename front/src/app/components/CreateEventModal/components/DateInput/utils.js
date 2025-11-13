/* eslint-disable react/prop-types */
import { addMinutes, dateToTime } from '@Zerf-dev/utils';

import { ReactComponent as Calendar } from '#assets/calendar.svg';
import { ReactComponent as Clock } from '#assets/clock.svg';
import { MODE } from '#components/DatePicker/constants';
import TimeInput from '#components/TimeInput';
import DatePicker from '#components/DatePicker';
import { buildDateDDddMM, minutesToTime, modifyTime, parseDate } from '#utils/date';

import DropDown from './components/DropDown';
import { COMPONENTS_IDS } from './constants';
import styles from './styles.module.scss';
import Options from './components/Options';

export const getNames = name => ({
  date: `${name}.date`,
  startTime: `${name}.start`,
  endTime: `${name}.end`
});

export const getEndTimeOptions = (startTime, optionsNumber, interval) =>
  Array(optionsNumber)
    .fill(startTime)
    .map((date, index) => {
      const minutes = interval * (index + 1);
      const time = addMinutes(date, minutes);
      return {
        label: `${dateToTime(time)} (${minutesToTime(minutes)})`,
        value: time
      };
    });

export const getComponents = ({ names, getValues, setValue, endTimeOptions }) => [
  {
    id: COMPONENTS_IDS.DATE,
    Component: DropDown,
    label: buildDateDDddMM(getValues(names.date)),
    Icon: Calendar,
    Options: ({ handleOpen }) => (
      <DatePicker
        mode={MODE.SINGLE}
        value={getValues(names.date)}
        setValue={value => {
          setValue(names.date, value);
          handleOpen();
        }}
      />
    ),
    dropDownContainer: styles.innerContainer
  },
  {
    id: COMPONENTS_IDS.START_TIME,
    Component: DropDown,
    label: dateToTime(getValues(names.startTime)),
    Icon: Clock,
    Options: () => (
      <TimeInput
        value={parseDate(getValues(names.startTime))}
        setValue={value => setValue(names.startTime, modifyTime(getValues(names.startTime), value))}
      />
    ),
    dropDownContainer: styles.innerContainer
  },
  {
    id: COMPONENTS_IDS.DECORATION,
    Component: 'span',
    className: styles.divider
  },
  {
    id: COMPONENTS_IDS.END_TIME,
    Component: DropDown,
    label: dateToTime(getValues(names.endTime)),
    Options: ({ handleOpen }) => (
      <Options
        options={endTimeOptions}
        onSelectOption={value => {
          setValue(names.endTime, value);
          handleOpen();
        }}
      />
    ),
    optionsDependencies: [endTimeOptions],
    dropDownContainer: styles.innerContainer
  }
];
