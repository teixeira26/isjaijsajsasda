import { DATES, DATES_TO_MODES } from '../ScheduleReportModal/constants';

import { formatDateESDayJs } from '#utils/date';

import { formatMonth, formatRange } from './utils';

export const MODE_TO_FORMAT = {
  [DATES_TO_MODES[DATES.MONTH]]: formatMonth,
  [DATES_TO_MODES[DATES.WEEK]]: formatRange,
  [DATES_TO_MODES[DATES.DAY]]: formatDateESDayJs
};
