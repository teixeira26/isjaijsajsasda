import { entityNotFound, invalidKeys } from '../errors.js';

import { getEntityExistenceValidation } from './entities.js';

export const getSubExistenceValidation = getEntityExistenceValidation('subscription', '1063');

export const getChangePlanValidations = (id, body) => [
  {
    check: subscription => Promise.resolve(!!subscription),
    err: () => entityNotFound(`id ${id}`, 'subscription', '1064')
  },
  {
    check: subscription =>
      Promise.resolve(subscription?.plan !== body?.planType || subscription?.period !== body?.period),
    err: () => invalidKeys('Plan and period cannot be the same', '1064')
  }
];
