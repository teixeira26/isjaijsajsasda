import { addDays, addHours, addMinutes } from '@Zerf-dev/utils';
import i18next from 'i18next';

import { addMonths } from '#utils/date';
import { EVENT_TYPE } from '#constants/event';
import { CASES_TYPES, LIST_FIELD_TYPE } from '#constants/legalCases';

import styles from './styles.module.scss';

export const BUTTONS_IDS = {
  SAVE: 'save',
  CANCEL: 'cancel'
};

export const FIELDS = {
  EVENT_TITLE: 'eventTitle',
  EVENT_TYPE: 'eventType',
  REMINDER: 'reminder',
  EVENT_DATE: 'eventDate',
  LEGAL_CASE: 'legalCase',
  LEGAL_ACTION: 'legalAction',
  AUDIENCE_LINK: 'audienceLink'
};

export const EVENT_TYPE_OPTIONS = [
  {
    label: i18next.t(`Event:${EVENT_TYPE.AUDIENCE}`),
    value: EVENT_TYPE.AUDIENCE,
    className: styles.audience
  },
  {
    label: i18next.t(`Event:${EVENT_TYPE.OTHER}`),
    value: EVENT_TYPE.OTHER,
    className: styles.other
  },
  {
    label: i18next.t(`Event:${EVENT_TYPE.REMINDER}`),
    value: EVENT_TYPE.REMINDER,
    className: styles.reminder
  },
  {
    label: i18next.t(`Event:${EVENT_TYPE.EXPIRATION}`),
    value: EVENT_TYPE.EXPIRATION,
    className: styles.expiration
  }
];

export const REMINDER_OPTIONS = [
  {
    label: i18next.t('ReminderOptions:minutesBefore', { value: 30 }),
    value: date => addMinutes(date, -30)
  },
  {
    label: i18next.t('ReminderOptions:hoursBefore', { value: 1 }),
    value: date => addHours(date, -1)
  },
  {
    label: i18next.t('ReminderOptions:daysBefore', { value: 1 }),
    value: date => addDays(date, -1)
  },
  {
    label: i18next.t('ReminderOptions:weeksBefore', { value: 1 }),
    value: date => addDays(date, -7)
  },
  {
    label: i18next.t('ReminderOptions:monthsBefore', { value: 1 }),
    value: date => addMonths(date, -1)
  }
];

export const legalActionQuery = id => ({
  id,
  caseType: CASES_TYPES.PJN_FILE,
  listFieldType: LIST_FIELD_TYPE.ACTIONS
});
