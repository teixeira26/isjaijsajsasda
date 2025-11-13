import { addDays, isSameDate } from '@Zerf-dev/utils';
import i18next from 'i18next';

import { mapToOptions } from '#components/Select/utils';
import { getUniqueDates, startOfDay } from '#utils/date';
import { getUniqueCases } from '#models/cases';
import { getEventsOfLegalCase, sortEventsByStartDate } from '#models/calendar';
import { isEmptyElement } from '#utils/array';
import { DAYS_TO_DIFFERENCE } from '#constants/dates';

import { BUTTON_IDS, RANGE_OPTIONS } from './constants';

export const getWeek = date => {
  const firstDayOfWeek = addDays(date, -DAYS_TO_DIFFERENCE[date.getDay()]);
  const lastDayOfWeek = addDays(date, 6 - DAYS_TO_DIFFERENCE[date.getDay()]);
  return { from: firstDayOfWeek, to: lastDayOfWeek };
};

export const getRangeOptions = () =>
  mapToOptions(
    RANGE_OPTIONS,
    (key, value) => value,
    value => value
  );

export const getButtons = (handleCancel, loadingDownload) => [
  {
    id: BUTTON_IDS.CANCEL,
    buttonChildren: i18next.t('Buttons:cancel'),
    onClick: handleCancel,
    intent: 'secondary',
    type: 'button',
    stylized: true
  },
  {
    id: BUTTON_IDS.DOWNLOAD,
    buttonChildren: i18next.t('Buttons:download'),
    type: 'submit',
    stylized: true,
    loading: loadingDownload
  }
];

export const formatEvents = (events, selectedFiles = []) => {
  const dates = getUniqueDates(events.map(event => startOfDay(event.startDate)));
  const eventsByDateAndLegalCase = dates.map(date => {
    const eventsOfDate = events.filter(event => isSameDate(startOfDay(event.startDate), date));
    const legalCasesOfDate = getUniqueCases(
      eventsOfDate.map(event => event.legalCase).filter(legalCase => selectedFiles.includes(legalCase.id))
    );
    const entries = legalCasesOfDate.map(legalCase => ({
      legalCase,
      events: sortEventsByStartDate(getEventsOfLegalCase(eventsOfDate, legalCase.id))
    }));
    return {
      date,
      entries
    };
  });
  const result = eventsByDateAndLegalCase.filter(({ entries }) => !isEmptyElement(entries));
  return [...result].sort((a, b) => a.date - b.date);
};
