/* eslint-disable max-lines */
import { GET_DAY, GET_MONTH, LOCALES, TIME_ZONES, WEEKEND_DAYS } from './constants';

/**
 * @module Date
 */

// Getters
const currentDate = () => new Date();
export const todayStringES = GET_DAY.ES[new Date().getDay()];
export const currentYear = currentDate().getFullYear();

// Formatting

/**
 * Given a date, represents it in Spanish as 'DD de Mes de YYYY'.
 * @function
 * @example
 * // returns '25 de Diciembre de 1995'
 * buildDateES(new Date('Mon, 25 Dec 1995 13:30:00 GMT'));
 * @param {Date} date Date
 * @returns {string} String
 */
export const buildDateES = date =>
  `${date.getDate()} de ${GET_MONTH.ES[date.getMonth()]} de ${date.getFullYear()}`;

/**
 * Given a date, represents it in Spanish as 'Dia DD de Mes de YYYY'.
 * @function
 * @example
 * // returns 'Lunes 25 de Diciembre de 1995'
 * buildDateES(new Date('Mon, 25 Dec 1995 13:30:00 GMT'));
 * @param {Date} date Date
 * @returns {string} String
 */
export const buildFullDateES = date => `${GET_DAY.ES[date.getDay()]} ${buildDateES(date)}`;

/**
 * Given a time in hours, returns it with a two digit format.
 * @function
 * @example
 * // returns '03'
 * formatTime('3');
 * @param {number} time Time in hours
 * @returns  {string} Formatted time
 */
export const formatTime = time => `0${time}`.slice(-2);

/**
 * Given a date, returns it formatted as 'HH:MM'
 * @function
 * @example
 * // returns for example '17:30'
 * dateToTime(new Date());
 * @param {Date} date Date
 * @returns {string} Formatted time
 */
export const dateToTime = date => `${formatTime(date.getHours())}:${formatTime(date.getMinutes())}`;

/**
 * Given a date, returns it formatted as 'MM/DD/YYYY, HH:MM'
 * @param {Date} date Date
 * @returns {string} Formatted date
 */
export const buildDateAndHour = date => `${date.toLocaleDateString()}, ${dateToTime(date)}`;

/**
 * Given a date, returns it formatted as UTC.
 * @function
 * @param {Date} date Date
 * @returns {Date} UTC Date
 */
export const dateToUTC = date =>
  new Date(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds()
  );

/**
 * Given a date, returns a date formatted according to the locale and the timezone.
 * @function
 * @example
 * // returns '25/12/1995'
 * formatDateES(new Date('Mon, 25 Dec 1995 13:30:00 GMT'));
 * @param {Date} date Date
 * @param {string} locale Locale
 * @param {string} timeZone Time zone
 * @returns {string} Formatted date
 */
export const formatDate = (date, locale, timeZone = TIME_ZONES.BUENOS_AIRES) =>
  date ? dateToUTC(date).toLocaleDateString(locale, { timeZone }) : undefined;

/**
 * Given a date, returns a date formatted as 'DD/MM/YYYY'.
 * @function
 * @example
 * // returns '25/12/1995'
 * formatDateES(new Date('Mon, 25 Dec 1995 13:30:00 GMT'));
 * @param {Date} date Date
 * @returns {string} Formatted date
 */
export const formatDateES = date => formatDate(date, LOCALES.ES_AR, TIME_ZONES.BUENOS_AIRES);

// Setters

/**
 * Adds a number of years to a date.
 * @function
 * @param {Date} date Date
 * @param {number} years Number of years
 * @returns {Date} Date with added years
 */
export const addYears = (date, years) => {
  const validDate = new Date(date);
  validDate.setFullYear(validDate.getFullYear() + years);
  return validDate;
};

/**
 * Adds a number of days to a date.
 * @function
 * @param {Date} date Date
 * @param {number} days Number of days
 * @returns {Date} Date with added days
 */
export const addDays = (date, days) => {
  const validDate = new Date(date);
  validDate.setDate(validDate.getDate() + days);
  return validDate;
};

/**
 * Adds a number of hours to a date.
 * @function
 * @param {Date} date Date
 * @param {number} hours Number of hours
 * @returns {Date} Date with added hours
 */
export const addHours = (date, hours) => {
  const validDate = date && new Date(date);
  validDate.setHours(validDate.getHours() + hours);
  return validDate;
};

/**
 * Adds a number of minutes to a date.
 * @function
 * @param {Date} date Date
 * @param {number} minutes Number of minutes
 * @returns {Date} Date with added minutes
 */
export const addMinutes = (date, minutes) => {
  const validDate = date && new Date(date);
  validDate.setMinutes(validDate.getMinutes() + minutes);
  return validDate;
};

// Mappers
/**
 * Given an array of dates, returns an array with the years of the dates.
 * @function
 * @example
 * // returns [2000, 2005, 2008]
 * mapDatesToYears([new Date(2000, 4, 30), new Date(2005, 11, 3), new Date(2008, 7, 12)]);
 * @param {Array} dates Dates
 * @returns {Array} Years
 */
export const mapDatesToYears = dates => dates && dates.map(date => new Date(date).getFullYear());

// Validations
/**
 * Given two date times, returns a boolean that indicates if the first one is before than the second one.
 * @function
 * @example
 * const today = new Date();
 * const tomorrow = addDays(today, 1);
 * // returns true
 * isDateTimeBefore(today, tomorrow);
 * @param {Date} startDateTime Date time
 * @param {Date} endDateTime Another Date time
 * @returns {boolean} If the first date time is before than the second one
 */
export const isDateTimeBefore = (startDateTime, endDateTime) =>
  new Date(startDateTime).getTime() < new Date(endDateTime).getTime();

/**
 * Given two dates, returns a boolean that indicates if the first one is before than the second one.
 * @function
 * @example
 * const today = new Date();
 * const tomorrow = addDays(today, 1);
 * // returns true
 * isBefore(today, tomorrow);
 * @param {Date} date Date
 * @param {Date} compareDate Another Date
 * @returns {boolean} If the first date is before than the second one
 */
export const isBefore = (date, compareDate) => new Date(date) < new Date(compareDate);

/**
 * Given two dates, returns a boolean that indicates if the first one is after than the second one.
 * @function
 * @example
 * const today = new Date();
 * const tomorrow = addDays(today, 1);
 * // returns false
 * isAfter(today, tomorrow);
 * @param {Date} date Date
 * @param {Date} compareDate Another Date
 * @returns {boolean} If the first date is after than the second one
 */
export const isAfter = (date, compareDate) => new Date(date) > new Date(compareDate);

/**
 * Given a date, returns a boolean that indicates if is before current date.
 * @function
 * @example
 * const tomorrow = addDays(new Date(), 1);
 * // returns true
 * isBeforeNow(tomorrow);
 * @param {Date} date Date
 * @returns {boolean} If the date is before the current date
 */
export const isBeforeNow = date => isBefore(date, currentDate());

/**
 * Given a date, returns a boolean that indicates if is after current date.
 * @function
 * @example
 * const tomorrow = addDays(new Date(), 1);
 * // returns false
 * isAfterNow(tomorrow);
 * @param {Date} date Date
 * @returns {boolean} If the date is after the current date
 */
export const isAfterNow = date => isAfter(date, currentDate());

/**
 * Given a date, returns a boolean that indicates if is from the current year.
 * @function
 * @example
 * // returns true
 * isFromCurrentYear(new Date());
 * @param {Date} date Date
 * @returns {boolean} If the date is from current year
 */
export const isFromCurrentYear = date => new Date(date).getFullYear() === currentYear;

/**
 * Given a date and a day, returns a boolean that indicates if the date's day is the same as the day passed by param.
 * @function
 * @example
 * const oneWeekLater = addDays(today, 7);
 * // returns true
 * const today = new Date();
 * isSameWeekDay(today, oneWeekLater.getDay());
 * @param {Date} date Date
 * @param {number} day Day
 * @returns {boolean} If the date's day is the same as the day passed by param
 */
export const isSameWeekDay = (date, day) => new Date(date).getDay() === day;

/**
 * Given a date and an array of valid days, validates if the date's day is included in the valid days.
 * @function
 * @param {Date} date Date
 * @param {Array} validDays Array of valid days
 * @returns {boolean} If Date's day is valid
 */
export const isAValidDay = (date, validDays) => validDays.includes(new Date(date).getDay());

/**
 * Given a date, returns a boolean that indicates if the date's day is a weekend day.
 * @function
 * @param {Date} date Date
 * @returns {boolean} If is weekend day
 */
export const isWeekendDay = date => isAValidDay(date, WEEKEND_DAYS);

/**
 * Given a date, returns a boolean that indicates if the date's day is a working day.
 * @function
 * @param {Date} date Date
 * @returns {boolean} If is working day
 */
export const isWorkingDay = date => !isWeekendDay(date);

/**
 * Given two dates, returns a boolean that indicates if they are the same date.
 * @function
 * @param {Date} date Date
 * @param {Date} compareDate Another date
 * @returns {boolean} If is same date
 */
export const isSameDate = (date, compareDate) =>
  date.getDate() === compareDate.getDate() &&
  date.getMonth() === compareDate.getMonth() &&
  date.getFullYear() === compareDate.getFullYear();

/**
 * Given a date and a a 'numberOfDays', returns a boolean that indicates if have passed
 * more than n days from the current date.
 * @function
 * @param {Date} date Date
 * @param {number} numberOfDays Number of days
 * @returns {boolean} If passed more than n days
 */
export const passedMoreThanNdays = (date, numberOfDays) =>
  isBefore(addDays(date, numberOfDays), currentDate());

/**
 * Given a date, an initial date and a end date, returns a boolean that indicates if the first date
 * is out of the range generated by the other two dates.
 * @function
 * @param {Date} date Date
 * @param {Date} initialDate Initial date
 * @param {Date} endDate End date
 * @returns {boolean} If is out of range
 */
export const isOutOfRange = (date, initialDate, endDate) =>
  isBefore(date, initialDate) || isAfter(date, endDate);

// Ranges
/**
 * Given two dates, returns an array with the dates in range between them.
 * @function
 * @param {*} startDate Start date
 * @param {*} endDate End date
 * @returns {Array} Array of dates in range
 */
export const getDatesRange = (startDate, endDate) => {
  const dateArray = [];
  let date = new Date(startDate);
  while (date <= endDate) {
    dateArray.push(new Date(date));
    date = addDays(date, 1);
  }
  return dateArray;
};

/**
 * Given two dates and a function, returns an array with the dates in range between them that fulfill the condition.
 * @function
 * @param {Date} startDate Start date
 * @param {Date} endDate End date
 * @param {function} filter Filter condition
 * @returns {Array} Dates
 */
export const getFilteredDatesRange = (startDate, endDate, filter) =>
  getDatesRange(startDate, endDate).filter(day => filter(day));

/**
 * Given two dates, returns an array with the dates in range between them that are working dates.
 * @function
 * @param {Date} startDate Start date
 * @param {Date} endDate End date
 * @returns {Array} Dates
 */
export const getWorkingDatesRange = (startDate, endDate) =>
  getFilteredDatesRange(startDate, endDate, isWorkingDay);

/**
 * Given two dates strings, returns the time range between them (in hours).
 * @function
 * @example
 * // returns '13:30 - 15:30'
 * getTimeRange('Mon, 25 Dec 1995 13:30:00 GMT', 'Mon, 25 Dec 1995 15:30:00 GMT');
 * @param {string} startDate Start date
 * @param {string} endDate End date
 * @returns {string} Range
 */
export const getTimeRange = (startDate, endDate) => {
  const startHour = dateToTime(new Date(startDate));
  const endHour = dateToTime(new Date(endDate));
  return `${startHour} - ${endHour}`;
};

/**
 * Given two dates, returns the number of days between (including them).
 * @function
 * @param {Date} startDate Start date
 * @param {Date} endDate End date
 * @returns {number} Number of days
 */
export const getNumberOfDaysBetween = (startDate, endDate) => getDatesRange(startDate, endDate).length;

/**
 * Given a date, returns a boolean that indicates if it's a valid date.
 * @function
 * @param {Date} date Date
 * @returns {boolean} If is valid date
 */
export const isValidDate = date => !isNaN(date) && date instanceof Date;
