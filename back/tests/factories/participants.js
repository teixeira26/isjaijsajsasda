import { PjnExpert } from '../../src/models/pjn/pjnExpert.js';
import { PjnParticipant } from '../../src/models/pjn/pjnParticipant.js';
import { PjnProsecutor } from '../../src/models/pjn/pjnProsecutors.js';
import casesObj from '../mocks/legalCases.js';

import { createLegalCase } from './legalCases.js';
import { createMany } from './helpers.js';

const { pjnCase } = casesObj;

const createAnyPjnParticipant = Model => async (participant, legalCase) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));
  return new Model({
    ...participant,
    pjnFile: aLegalCase.id
  }).save();
};

const createManyPjnParticipants = Model => async (numberOfParticipants, participant, legalCase) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));
  return createMany(Model, { ...participant, pjnFile: aLegalCase.id })(numberOfParticipants);
};

export const createPjnParticipant = createAnyPjnParticipant(PjnParticipant);
export const createManyParticipants = createManyPjnParticipants(PjnParticipant);
export const createPjnExpert = createAnyPjnParticipant(PjnExpert);
export const createManyExperts = createManyPjnParticipants(PjnExpert);
export const createPjnProsecutor = createAnyPjnParticipant(PjnProsecutor);
export const createManyProsecutors = createManyPjnParticipants(PjnProsecutor);
