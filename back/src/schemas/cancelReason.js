import errors from './errors.js';

export default {
  'cancelReason.type': {
    in: ['body'],
    isString: true,
    errorMessage: errors.CANCEL_REASON.TYPE
  },
  'cancelReason.description': {
    in: ['body'],
    isString: true,
    optional: { options: { nullable: true } }
  }
};
