import errors from './errors.js';

export default {
  name: {
    in: ['body'],
    isString: true,
    isEmpty: { negated: true },
    errorMessage: errors.WORKSPACE.NAME
  },
  picture: {
    in: ['body'],
    isString: true,
    errorMessage: errors.WORKSPACE.PICTURE
  }
};
