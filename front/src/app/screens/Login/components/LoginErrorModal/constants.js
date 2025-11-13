import i18next from 'i18next';

const AUTH0_LOGIN_ERROR_CODES = {
  NOT_VERIFIED_EMAIL: '00001',
  EMAIL_DOMAIN_ERROR: '00002'
};

export const LOGIN_ERROR_MESSAGES = {
  [AUTH0_LOGIN_ERROR_CODES.NOT_VERIFIED_EMAIL]: i18next.t('LoginError:notVerifiedEmail'),
  [AUTH0_LOGIN_ERROR_CODES.EMAIL_DOMAIN_ERROR]: i18next.t('LoginError:emailDomainError')
};
