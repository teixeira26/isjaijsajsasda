import { instanceOf, oneOf, oneOfType, shape, string } from 'prop-types';

import { EVENT_TYPE } from '#constants/event';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

const eventType = shape({
  type: oneOf(Object.values(EVENT_TYPE)),
  typeFields: shape({
    audienceLink: string
  })
});

const legalCase = shape({
  number: string,
  cover: string
});

const legalAction = shape({
  loadDate: string,
  description: string
});

const evidenceType = oneOf(Object.values(EVIDENCES_TYPE));
const detail = string;

const evidences = {
  expertEvidence: shape({
    evidenceType,
    type: string,
    points: string
  }),
  informativeEvidence: shape({
    evidenceType,
    addressee: string,
    order: string
  }),
  testimonyEvidence: shape({
    evidenceType,
    callNumber: string,
    witnessesNames: string
  }),
  otherEvidence: shape({
    evidenceType,
    detail
  }),
  documentaryEvidence: shape({
    evidenceType,
    detail
  })
};

export const event = shape({
  id: string,
  title: string,
  eventType,
  reminder: instanceOf(Date),
  startDate: instanceOf(Date),
  endDate: instanceOf(Date),
  legalCase,
  legalAction,
  legalEvidence: oneOfType(Object.values(evidences))
});
