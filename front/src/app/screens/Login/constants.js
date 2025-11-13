import i18next from 'i18next';

import { origin } from '#utils/window';
import { ROUTES } from '#constants/routes';
import { EMAIL_REGEX } from '#constants/regex';

export const FIELDS = {
  EMAIL: 'email',
  PASSWORD: 'password'
};

export const INITIAL_VALUES = {
  [FIELDS.EMAIL]: '',
  [FIELDS.PASSWORD]: ''
};

export const REDIRECT_URI = `${origin()}${ROUTES.LOGIN_REDIRECT.path}`;

export const EMAIL_VALIDATION = {
  pattern: {
    value: EMAIL_REGEX,
    message: i18next.t('Forms:invalidField')
  }
};
