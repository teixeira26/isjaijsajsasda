import { PjnExpert } from '#models/pjn/pjnExpert.js';
import { PjnProsecutor } from '#models/pjn/pjnProsecutors.js';

export const EXTRA_PARTICIPANT_TYPE = {
  EXPERTS: 'peritos',
  PROSECUTORS: 'fiscales'
};

// eslint-disable-next-line id-length
export const EXTRA_PARTICIPANT_CREATION_FUNCTION = {
  [EXTRA_PARTICIPANT_TYPE.EXPERTS]: (pjnFile, otherFields) =>
    new PjnExpert({ pjnFile: pjnFile.id, ...otherFields }),
  [EXTRA_PARTICIPANT_TYPE.PROSECUTORS]: (pjnFile, otherFields) =>
    new PjnProsecutor({ pjnFile: pjnFile.id, ...otherFields })
};

export const EXTRA_PARTICIPANT_FIELDS_NAMES = {
  [EXTRA_PARTICIPANT_TYPE.EXPERTS]: ['name', 'profession'],
  [EXTRA_PARTICIPANT_TYPE.PROSECUTORS]: ['prosecution', 'prosecutor']
};
