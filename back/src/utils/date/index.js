/* eslint-disable id-length */
import { t as translation } from 'i18next';
import { addDays, addMinutes, dateToTime, formatTime, isAfter, isWeekendDay } from '@Zerf-dev/utils';

import { ARGENTINA_HOLIDAYS, FRIDAY, GET_DAY, GET_MONTH, TUESDAY } from '#utils/date/constants.js';

// Getters
const ARGENTINA_TIMEZONE = 'GMT-3';
export const currentDate = () => new Date();
export const getTimezone = stringDate => stringDate.match(/GMT[-|+][0-9]{4}(\s\(.+\))?/)[0].replace(/0/g, '');
export const getGTMValue = timezone => timezone.match(/[-|+][0-9]/)[0];

// Formatting

// Día, DD Mes
export const buildDayDDMonthDate = date =>
  `${GET_DAY.ES[date.getDay()]}, ${date.getDate()} ${GET_MONTH.ES[date.getMonth()]}`;

// DD/MM/YYYY
export const buildDateDDMMYYY = date =>
  `${formatTime(date.getDate())}/${formatTime(date.getMonth() + 1)}/${date.getFullYear()}`;

// DD/MM/YYYY usando UTC (para expedientes públicos)
export const buildDateDDMMYYYUTC = date =>
  `${formatTime(date.getUTCDate())}/${formatTime(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;

// HH:MM - HH:MM
export const buildHourRange = (startDate, endDate) => `${dateToTime(startDate)} - ${dateToTime(endDate)}`;

export const addMonths = (date, months) => {
  const validDate = date && new Date(date);
  validDate.setMonth(validDate.getMonth() + months);
  return validDate;
};

// HH:MM:SS
export const dateToTimeWithSeconds = date =>
  `${formatTime(date.getHours())}:${formatTime(date.getMinutes())}:${formatTime(date.getSeconds())}`;

// MM/DD/YYYY
export const formatToMMDDDate = date => {
  const [day, month, year] = date.split('/');
  return `${month}/${day}/${year}`;
};

// DD/MM/YYYY - HH:MM
export const buildDateAndHour = date => `${buildDateDDMMYYY(date)} - ${dateToTime(date)}hs`;

// DD/MM/YYYY, HH:MM:SS
export const buildDateAndHourWithSeconds = date =>
  `${date.toLocaleDateString()}, ${dateToTimeWithSeconds(date)}`;

// Setters
export const setTimezone = (date, timeZone = ARGENTINA_TIMEZONE) =>
  addMinutes(date, getGTMValue(timeZone) * 60);

// Validations
export const areSameDate = (aDate, otherDate) => new Date(aDate).getTime() === new Date(otherDate).getTime();

export const isAfterOrSameDate = (date, compareDate) =>
  isAfter(date, compareDate) || areSameDate(date, compareDate);

export const isDateBetween = (minDate, maxDate, date) => date >= minDate && date <= maxDate;

export const isIncludedDay = (date, days) => days.includes(new Date(date).getDay());

export const itsTuesdayOrFriday = () => isIncludedDay(currentDate(), [TUESDAY, FRIDAY]);

export const areSameDay = (date, compareDate) =>
  date.getDate() === compareDate.getDate() &&
  date.getMonth() === compareDate.getMonth() &&
  date.getFullYear() === compareDate.getFullYear();

export const isArgentinaHoliday = date =>
  ARGENTINA_HOLIDAYS.some(holidayDate => areSameDay(date, holidayDate));

export const getNextBusinessDay = date => {
  const newDate = addDays(date, 1);
  return isWeekendDay(newDate) || isArgentinaHoliday(newDate)
    ? getNextBusinessDay(addDays(newDate, 1))
    : newDate;
};

// Ranges

// It includes both dates
export const isToday = date => areSameDay(date, currentDate());

export const getYesterday = () => addDays(currentDate(), -1);

export const isYesterday = date => areSameDay(date, getYesterday());

export const isTodayOrYesterday = date => isToday(date) || isYesterday(date);

export const setStartOfDay = date => new Date(date).setHours(0, 0, 0, 0);

export const getYesterdayStartOfDay = () => new Date(setStartOfDay(getYesterday()));

const ONE_BY_THOUSAND = 1 / 1000;
const ONE_BY_SIXTY = 1 / 60;
const MINUTES_MODULE = 60;
const HOUR_MODULE = 24;

export const getHoursAndMinutesLabel = (hours, minutes) =>
  hours > 0 ? `${hours}:${formatTime(minutes)} hs` : `${minutes} min`;

export const getDifferenceBetweenDatesLabel = (aDate, otherDate) => {
  const difference = Math.abs(aDate - otherDate);
  const days = Math.floor((difference * ONE_BY_THOUSAND * ONE_BY_SIXTY * ONE_BY_SIXTY) / HOUR_MODULE);
  const hours = Math.floor((difference * ONE_BY_THOUSAND * ONE_BY_SIXTY * ONE_BY_SIXTY) % HOUR_MODULE);
  const minutes = Math.floor((difference * ONE_BY_THOUSAND * ONE_BY_SIXTY) % MINUTES_MODULE);
  return days > 0 ? translation('Date:days', { days }) : getHoursAndMinutesLabel(hours, minutes);
};

export const isStringOrDate = date => typeof date === 'string' || date instanceof Date;

export const parseDateToDateArray = date => [
  date.getUTCFullYear(),
  date.getUTCMonth() + 1,
  date.getUTCDate(),
  date.getUTCHours(),
  date.getUTCMinutes()
];
