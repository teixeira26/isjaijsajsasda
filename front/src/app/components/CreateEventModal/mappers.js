import { isEmptyObject } from '@Zerf-dev/utils';

import { convertToLink } from '#utils/array';

import { FIELDS } from './constants';
import { getEventTypeOption, getReminderOption, legalActionToOption, legalCasesToOption } from './utils';

const { mergeDates, convertToDate } = require('#utils/date');

const mapEventDate = ({ date, start, end }) => ({
  startDate: mergeDates(date, start),
  endDate: mergeDates(date, end)
});

export const mapFormData = ({
  eventTitle,
  eventType,
  audienceLink,
  reminder,
  eventDate,
  legalCase,
  legalAction
}) => ({
  title: eventTitle,
  eventType: {
    type: eventType?.value,
    typeFields: {
      audienceLink: audienceLink && convertToLink(audienceLink)
    }
  },
  reminder: reminder && reminder?.value(mergeDates(eventDate?.date, eventDate?.start)),
  legalCase: legalCase?.value?.id,
  legalAction: legalAction?.value?.id,
  ...mapEventDate(eventDate)
});

export const mapEventData = ({ title, eventType, reminder, startDate, endDate, legalCase, legalAction }) => ({
  [FIELDS.EVENT_TITLE]: title,
  [FIELDS.EVENT_TYPE]: getEventTypeOption(eventType?.type),
  [FIELDS.AUDIENCE_LINK]: eventType?.typeFields?.audienceLink,
  [FIELDS.REMINDER]: reminder ? getReminderOption(convertToDate(startDate), convertToDate(reminder)) : null,
  [FIELDS.EVENT_DATE]: {
    date: convertToDate(startDate),
    start: convertToDate(startDate),
    end: convertToDate(endDate)
  },
  [FIELDS.LEGAL_CASE]: isEmptyObject(legalCase) ? null : legalCasesToOption(legalCase),
  [FIELDS.LEGAL_ACTION]: isEmptyObject(legalAction) ? null : legalActionToOption(legalAction)
});
