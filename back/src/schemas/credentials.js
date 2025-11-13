import errors from './errors.js';

export default {
  systemType: {
    in: ['body'],
    isString: true,
    errorMessage: errors.CREDENTIALS.SYSTEM_TYPE
  },
  username: {
    in: ['body'],
    isString: true,
    errorMessage: errors.CREDENTIALS.USERNAME
  },
  password: {
    in: ['body'],
    isString: true,
    errorMessage: errors.CREDENTIALS.PASSWORD
  }
};
