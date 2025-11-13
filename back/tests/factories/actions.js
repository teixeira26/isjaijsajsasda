import { PjnAction } from '../../src/models/pjn/pjnAction.js';
import casesObj from '../mocks/legalCases.js';
import actionObj from '../mocks/actions.js';

import { createLegalCase } from './legalCases.js';
import { createMany } from './helpers.js';

const { pjnCase } = casesObj;
const { pjnAction } = actionObj;

export const createPjnAction = async (action = pjnAction, legalCase) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));

  return new PjnAction({ ...action, pjnFile: aLegalCase.id }).save();
};

export const createPjnActionWithComments = async (action = pjnAction, legalCase, user, workspace) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));
  const { comments, ...otherActionFields } = action;

  return new PjnAction({
    ...otherActionFields,
    pjnFile: aLegalCase.id,
    comments: comments.map(comment => ({ ...comment, user: user.id, workspace: workspace?.id }))
  }).save();
};

export const createManyActions = async (numberOfActions, action = pjnAction, legalCase) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));
  return createMany(PjnAction, { ...action, pjnFile: aLegalCase.id })(numberOfActions);
};
