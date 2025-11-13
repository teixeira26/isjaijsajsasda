import i18next from 'i18next';

import { CUIT_REGEX, EMAIL_REGEX, NUMBER_REGEX } from '#constants/regex';

export const isValidEmail = email => EMAIL_REGEX.test(email);

export const isValidEmailOrEmpty = email => !email || isValidEmail(email);

export const cuitValidation = {
  pattern: {
    value: CUIT_REGEX,
    message: i18next.t('Validations:invalidCuit')
  }
};

export const trimValidation = errorMessage => ({
  validate: value => !!value.trim().length || errorMessage
});

export const requiredValidation = errorMessage => ({
  required: errorMessage
});

export const minimumValidation = (min, errorMessage) => ({
  min: {
    value: min,
    message: errorMessage
  }
});

export const exactLengthValidation = (value, message) => ({
  minLength: { value, message },
  maxLength: { value, message }
});

export const cuitValidationWithMessage = message => ({
  pattern: {
    value: CUIT_REGEX,
    message
  }
});

export const emailPatternValidation = {
  pattern: {
    value: EMAIL_REGEX,
    message: i18next.t('Validations:invalidEmail')
  }
};

export const requiredValidationWithMessage = requiredValidation(i18next.t('Validations:required'));

export const trueValidation = {
  validate: value => value || i18next.t('Validations:required')
};

export const numbersOnlyValidation = event => !(event.key.length === 1 && NUMBER_REGEX.test(event.key));

export const isEnterValidation = event => event.key === 'Enter';

export const URL_REGEX =
  /(http(s)?:\/\/.)?(www\.)?[-a-zA-Z0-9@:%._+~#=]{2,256}\.[a-z]{2,6}\b([-a-zA-Z0-9@:%_+.~#?&//=]*)/g;

export const isURL = url => url?.match(URL_REGEX);
