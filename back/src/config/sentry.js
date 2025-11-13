import * as Sentry from '@sentry/node';
import * as Tracing from '@sentry/tracing';
import { ProfilingIntegration } from '@sentry/profiling-node';

import { HEALTH_TRANSACTION } from '../constants/sentry.js';

import { logger } from '#logger';

import { VALID_SENTRY_ENVS } from '#constants/envs.js';
import { getRequestId } from '#utils/asyncLocalStorage.js';

const samplerFunction = samplingContext => {
  const sampleRatePerName = {
    [HEALTH_TRANSACTION]: 0
  };

  const sampleRatePerOperation = {
    task: 0.1
  };

  return (
    sampleRatePerName[samplingContext?.transactionContext?.name] ||
    sampleRatePerOperation[samplingContext?.transactionContext?.op] ||
    0.1
  );
};

export const initSentry = app => {
  if (VALID_SENTRY_ENVS.includes(process.env.SENTRY_ENV)) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      release: process.env.RELEASE || 'test',
      integrations: [
        // Enable Profiling
        new ProfilingIntegration(),
        ...(app
          ? [
              // Enable HTTP calls tracing
              new Sentry.Integrations.Http({ tracing: true }),
              // Enable Express.js middleware tracing
              new Tracing.Integrations.Express({ app })
            ]
          : [])
      ],
      profilesSampler: samplerFunction,
      environment: process.env.SENTRY_ENV,
      tracesSampler: samplerFunction
    });
  } else {
    logger.warn(
      `You are trying to initialize Sentry with an invalid ENV. Please use one of ${VALID_SENTRY_ENVS.join(
        ' | '
      )}`
    );
  }
};

export const configureTransaction = transactionOptions => {
  const transaction = Sentry.startTransaction(transactionOptions);
  transaction.setTag('request.id', getRequestId());
  Sentry.getCurrentHub().configureScope(scope => scope.setSpan(transaction));
  return transaction;
};

export const closeSentry = async transaction => {
  logger.info('Closing sentry...');
  transaction.finish();
  await Sentry.close();
  logger.info('Sentry closed');
};
