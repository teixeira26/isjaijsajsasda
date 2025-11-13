import errors from './errors.js';

import { SUBSCRIPTION_PLANS, SUBSCRIPTION_PLANS_PERIOD } from '#constants/subscriptions.js';

export default {
  planType: {
    in: ['query'],
    isIn: {
      options: [Object.values(SUBSCRIPTION_PLANS)]
    },
    errorMessage: errors.PLAN_ID.PLAN_TYPE
  },
  period: {
    in: ['query'],
    isIn: {
      options: [Object.values(SUBSCRIPTION_PLANS_PERIOD)]
    },
    errorMessage: errors.PLAN_ID.PERIOD
  }
};
