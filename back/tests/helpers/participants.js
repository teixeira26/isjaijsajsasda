/* eslint-disable id-length */
import expertObj from '../mocks/experts.js';
import participantObj from '../mocks/participants.js';
import prosecutorObj from '../mocks/prosecutors.js';
import {
  createManyExperts,
  createManyParticipants,
  createManyProsecutors,
  createPjnExpert,
  createPjnParticipant,
  createPjnProsecutor
} from '../factories/participants.js';

const { pjnParticipant, pjnParticipantWithOtherType } = participantObj;
const { pjnExpert, pjnExpertWithOtherProfession } = expertObj;
const { pjnProsecutor, pjnProsecutorWithOtherProsecution } = prosecutorObj;

export const PJN_PARTICIPANT_TYPE = {
  EXPERTS: 'experts',
  PARTICIPANTS: 'participants',
  PROSECUTORS: 'prosecutors'
};

export const PJN_PARTICIPANT_CREATIONS_FUNCTION = {
  [PJN_PARTICIPANT_TYPE.EXPERTS]: createManyExperts,
  [PJN_PARTICIPANT_TYPE.PARTICIPANTS]: createManyParticipants,
  [PJN_PARTICIPANT_TYPE.PROSECUTORS]: createManyProsecutors
};

export const PJN_PARTICIPANT_CREATION_FUNCTION = {
  [PJN_PARTICIPANT_TYPE.EXPERTS]: createPjnExpert,
  [PJN_PARTICIPANT_TYPE.PARTICIPANTS]: createPjnParticipant,
  [PJN_PARTICIPANT_TYPE.PROSECUTORS]: createPjnProsecutor
};

export const PJN_PARTICIPANT_DEFAULT_VALUE = {
  [PJN_PARTICIPANT_TYPE.EXPERTS]: pjnExpert,
  [PJN_PARTICIPANT_TYPE.PARTICIPANTS]: pjnParticipant,
  [PJN_PARTICIPANT_TYPE.PROSECUTORS]: pjnProsecutor
};

export const PJN_PARTICIPANT_UPDATING_FIELDS = {
  [PJN_PARTICIPANT_TYPE.EXPERTS]: { emails: 'test-email@test.email.com', contacts: '+54 11111111' },
  [PJN_PARTICIPANT_TYPE.PARTICIPANTS]: { emails: 'test-email@test.email.com', contacts: '+54 11111111' },
  [PJN_PARTICIPANT_TYPE.PROSECUTORS]: {}
};

export const PJN_PARTICIPANT_OTHER_VALUE = {
  [PJN_PARTICIPANT_TYPE.EXPERTS]: pjnExpertWithOtherProfession,
  [PJN_PARTICIPANT_TYPE.PARTICIPANTS]: pjnParticipantWithOtherType,
  [PJN_PARTICIPANT_TYPE.PROSECUTORS]: pjnProsecutorWithOtherProsecution
};

export const PJN_PARTICIPANT_FILTER_KEY = {
  [PJN_PARTICIPANT_TYPE.EXPERTS]: 'profession',
  [PJN_PARTICIPANT_TYPE.PARTICIPANTS]: 'type',
  [PJN_PARTICIPANT_TYPE.PROSECUTORS]: 'prosecution'
};
