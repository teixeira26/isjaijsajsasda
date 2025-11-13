import { isValidEmail } from '#utils/validations';

import { ERRORS, ERROR_IDS } from './constants';

export const validations = (emails, email) => [
  {
    validationNotFulfilled: !isValidEmail(email),
    error: ERRORS[ERROR_IDS.INVALID]
  },
  {
    validationNotFulfilled: emails.length === 5,
    error: ERRORS[ERROR_IDS.MAX_QUANTITY]
  },
  {
    validationNotFulfilled: [...emails, email].length === 0,
    error: ERRORS[ERROR_IDS.REQUIRED]
  },
  {
    validationNotFulfilled: emails.some(
      value => !value.localeCompare(email, undefined, { sensitivity: 'accent' })
    ),
    error: ERRORS[ERROR_IDS.EXISTS]
  }
];

export const runValidation = (emails, email) =>
  validations(emails, email).find(({ validationNotFulfilled }) => validationNotFulfilled);
