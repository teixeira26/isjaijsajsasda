import errors from './errors.js';

export default {
  email: {
    in: ['query'],
    isEmail: true,
    errorMessage: errors.USER.EMAIL
  }
};
