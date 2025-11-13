import errors from './errors.js';

export default {
  token: {
    in: ['body'],
    isString: true,
    errorMessage: errors.SUBSCRIPTIONS.TOKEN
  },
  'payer.email': {
    in: ['body'],
    isString: true,
    errorMessage: errors.SUBSCRIPTIONS.PAYER_EMAIL
  },
  planType: {
    in: ['body'],
    isString: true,
    errorMessage: errors.SUBSCRIPTIONS.PLAN_TYPE
  },
  period: {
    in: ['body'],
    isString: true,
    errorMessage: errors.SUBSCRIPTIONS.PERIOD
  }
};
