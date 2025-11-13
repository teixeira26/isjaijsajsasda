import errors from './errors.js';

export default {
  name: {
    in: ['body'],
    isString: true,
    errorMessage: errors.USER.NAME,
    optional: true
  },
  surname: {
    in: ['body'],
    isString: true,
    errorMessage: errors.USER.SURNAME,
    optional: true
  },
  country: {
    in: ['body'],
    isString: true,
    errorMessage: errors.USER.COUNTRY,
    optional: true
  },
  province: {
    in: ['body'],
    isString: true,
    errorMessage: errors.USER.PROVINCE,
    optional: true
  },
  emailsToNotify: {
    in: ['body'],
    isArray: true,
    errorMessage: errors.USER.EMAILS_TO_NOTIFY,
    optional: true
  }
};
