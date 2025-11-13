import i18next from 'i18next';
import dayjs from 'dayjs';

import {
  buildDateDDMMYYY,
  currentDate,
  endOfDay,
  endOfMonth,
  getFullMonthName,
  getMonths,
  getYear,
  isDate,
  startOfDay,
  startOfMonth
} from '#utils/date';
import { MONGO_KEYS } from '#constants/query';

import { getWeek } from './utils';

export const BUTTON_IDS = {
  CANCEL: 'cancel',
  DOWNLOAD: 'download'
};

export const FIELDS = {
  REPORT_RANGE: 'reportRange',
  DATES: 'dates',
  SELECTED_FILES: 'selectedFiles'
};

export const DATES = {
  WEEK: 'week',
  MONTH: 'month',
  DAY: 'day'
};

export const DEFAULT_DATES = {
  [DATES.WEEK]: getWeek(currentDate()),
  [DATES.MONTH]: getMonths()[dayjs().month()].value,
  [DATES.DAY]: currentDate()
};

export const DATES_TO_MODES = {
  [DATES.WEEK]: 'range',
  [DATES.MONTH]: 'month',
  [DATES.DAY]: 'single'
};

export const RANGE_OPTIONS = {
  [DATES.WEEK]: i18next.t('Dates:week'),
  [DATES.MONTH]: i18next.t('Dates:month'),
  [DATES.DAY]: i18next.t('Dates:day')
};

export const RANGE_TO_MAPPER = {
  [DATES.WEEK]: range => `${buildDateDDMMYYY(range?.from)} - ${buildDateDDMMYYY(range?.to)}`,
  [DATES.MONTH]: date => `${getFullMonthName(date)} ${getYear(date)}`,
  [DATES.DAY]: buildDateDDMMYYY
};

export const MODE_TO_QUERY = {
  [DATES.WEEK]: range => ({ [MONGO_KEYS.GTE]: range?.from, [MONGO_KEYS.LT]: range?.to }),
  [DATES.MONTH]: month => ({
    [MONGO_KEYS.GTE]: startOfMonth(month),
    [MONGO_KEYS.LT]: endOfMonth(month)
  }),
  [DATES.DAY]: day => ({
    [MONGO_KEYS.GTE]: startOfDay(day),
    [MONGO_KEYS.LT]: endOfDay(day)
  })
};

export const VALIDATE_MODE = {
  [DATES.WEEK]: range => !!range?.from,
  [DATES.MONTH]: month => !!month?.startOf?.('month'),
  [DATES.DAY]: isDate
};
