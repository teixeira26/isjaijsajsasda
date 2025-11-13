import { PjnAction } from './pjnAction.js';
import { PjnEvidence } from './pjnEvidence/pjnEvidence.js';
import { PjnExpert } from './pjnExpert.js';
import { PjnParticipant } from './pjnParticipant.js';
import { PjnProsecutor } from './pjnProsecutors.js';

// eslint-disable-next-line id-length
export const PJN_FILES_RELATED_CONTENT_MODELS = [
  PjnAction,
  PjnEvidence,
  PjnExpert,
  PjnParticipant,
  PjnProsecutor
];
