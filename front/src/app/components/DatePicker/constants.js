import MonthPickerCalendar from './components/MonthPickerCalendar';

export const FROM_YEAR = 2000;
export const TO_YEAR = 2050;

export const MODE = {
  RANGE: 'range',
  SINGLE: 'single',
  MONTH: 'month'
};

export const MODE_TO_COMPONENT = {
  [MODE.MONTH]: MonthPickerCalendar
};

export const ARROW_WIDTH = 16;
