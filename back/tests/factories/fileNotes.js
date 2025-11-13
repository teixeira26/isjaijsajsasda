import notesObj from '../mocks/fileNotes.js';
import legalCaseObj from '../mocks/legalCases.js';
import { PjnNote } from '../../src/models/pjn/pjnNotes.js';

import { createMany } from './helpers.js';
import { createLegalCase } from './legalCases.js';

const { defaultNote } = notesObj;
const { pjnCase } = legalCaseObj;

export const createNote = async (note = defaultNote, legalCase) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));
  return new PjnNote({
    ...note,
    pjnFile: aLegalCase.id
  }).save();
};

export const createManyNotes = async (numberOfNotes, note = defaultNote, legalCase) => {
  const aLegalCase = legalCase || (await createLegalCase(pjnCase));
  return createMany(PjnNote, { ...note, pjnFile: aLegalCase.id })(numberOfNotes);
};
