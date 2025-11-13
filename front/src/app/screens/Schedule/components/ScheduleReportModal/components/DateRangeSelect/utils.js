import i18next from 'i18next';

import { WEEK } from '#constants/dates';

export const hasEventsValidation = (hasEvents, mode) => ({
  validate: () => hasEvents || i18next.t(`ScheduleReport:${mode}Error`)
});

export const isWeek = reportRange => reportRange === WEEK;
