import { dateToTime, isValidDate, isEmptyObject } from '@Zerf-dev/utils';

import { getReminderOption } from '../CreateEventModal/utils';

import { buildDateDDddMM } from '#utils/date';

import { EVIDENCE_MAPPER_BY_TYPE } from './constants';
import { translateEventFields } from './utils';

const legalEvidenceMapper = legalEvidence =>
  EVIDENCE_MAPPER_BY_TYPE[legalEvidence?.evidenceType](legalEvidence);

const legalCaseMapper = legalCase =>
  !isEmptyObject(legalCase) && `[${legalCase?.number}] ${legalCase?.cover}`;

const legalActionMapper = legalAction => `[${legalAction?.loadDate}] ${legalAction?.description}`;

export const eventMapper = event => ({
  ...event,
  audienceLink: event?.eventType?.typeFields?.audienceLink,
  reminder:
    isValidDate(event?.reminder) &&
    translateEventFields('reminderTemplate', {
      time: getReminderOption(event?.start, event?.reminder)?.label
    }),
  date: buildDateDDddMM(event?.start),
  duration: `${dateToTime(event?.start)} - ${dateToTime(event?.end)}hs`,
  legalCase: legalCaseMapper(event?.legalCase),
  legalAction: !isEmptyObject(event?.legalAction) && legalActionMapper(event?.legalAction),
  legalActionId: event?.legalAction?.id,
  legalEvidence: event?.legalEvidence && legalEvidenceMapper(event?.legalEvidence)
});
