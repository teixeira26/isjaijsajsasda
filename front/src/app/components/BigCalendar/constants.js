import { momentLocalizer } from 'react-big-calendar';
import i18next from 'i18next';
import moment from 'moment';
import { dateToTime } from '@Zerf-dev/utils';

export const ACCESSOR = {
  START: 'start',
  END: 'end'
};

export const LOCALIZER = momentLocalizer(moment);

export const VIEWS = { DAY: 'day', WEEK: 'week', MONTH: 'month' };

export const ALL_VIEWS = Object.values(VIEWS);

export const FORMATS = {
  timeGutterFormat: date => dateToTime(date),
  eventTimeRangeFormat: ({ start, end }) => `${dateToTime(start)} - ${dateToTime(end)}`
};

export const TRANSLATIONS = {
  next: i18next.t('Calendar:next'),
  previous: i18next.t('Calendar:previous'),
  today: i18next.t('Calendar:today'),
  month: i18next.t('Calendar:month'),
  showMore: count => i18next.t('Calendar:showMore', { count }),
  week: i18next.t('Calendar:week'),
  day: i18next.t('Calendar:day')
};
