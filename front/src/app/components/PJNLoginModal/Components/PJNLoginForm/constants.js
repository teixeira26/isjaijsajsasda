import i18next from 'i18next';

import { CREATE_CREDENTIAL_ERRORS } from '#redux/Auth/constants';

export const PJN_INPUT_IDS = {
  USERNAME: 'username',
  PASSWORD: 'password'
};

export const LINKS = [
  {
    name: i18next.t('PJNLoginForm:forgotPassword'),
    href: 'https://sso.pjn.gov.ar/auth/realms/pjn/login-actions/reset-credentials?client_id=pjn-portal&tab_id=VL2LYgMEdo8'
  }
];

export const ERROR_MESSAGES = {
  [CREATE_CREDENTIAL_ERRORS.UNAUTHORIZED]: i18next.t('PJNLoginForm:unauthorizedError')
};

export const ERROR_TYPES = {
  CUSTOM: 'custom'
};
