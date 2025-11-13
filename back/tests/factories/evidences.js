import { PjnEvidence } from '../../src/models/pjn/pjnEvidence/pjnEvidence.js';
import casesObj from '../mocks/legalCases.js';
import evidenceObj from '../mocks/evidences.js';

import { createLegalCase } from './legalCases.js';
import { createMany } from './helpers.js';

const { pjnCase } = casesObj;
const { pjnExpertEvidence } = evidenceObj;

export const createPjnEvidence = async (evidence = pjnExpertEvidence, legalCase, workspace) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));

  return new PjnEvidence({ ...evidence, pjnFile: aLegalCase.id, workspace }).save();
};

export const createManyEvidences = async (
  numberOfEvidences,
  evidence = pjnExpertEvidence,
  legalCase,
  workspace
) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));
  return createMany(PjnEvidence, { ...evidence, pjnFile: aLegalCase.id, workspace })(numberOfEvidences);
};
