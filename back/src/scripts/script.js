import * as Sentry from '@sentry/node';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

import { initDatabase } from '../db.js';
import '../config/i18n.js';

import { logger } from '#logger';

import { closeSentry, configureTransaction, initSentry } from '#config/sentry.js';
import { SECRETS_FILE_PER_ENV } from '#constants/secrets.js';
import { getRequestId } from '#utils/asyncLocalStorage.js';
import { executeWithAsyncStore } from '#middlewares/logger.js';

export const createScript = (scriptDescription, action) => {
  executeWithAsyncStore(uuidv4(), async () => {
    dotenv.config({ path: SECRETS_FILE_PER_ENV[process.env.NODE_ENV] });
    initSentry();

    const transaction = configureTransaction({
      name: scriptDescription,
      op: 'task'
    });

    initDatabase();

    logger.info(`Starting ${scriptDescription}`);
    try {
      await action();
      logger.info(`Finished ${scriptDescription}`);
    } catch (err) {
      logger.error(err);
      Sentry.captureException(err, {
        tags: {
          'request.id': getRequestId(),
          op: 'task',
          jobName: scriptDescription
        }
      });

      await closeSentry(transaction);
      process.exit(1);
    }

    await closeSentry(transaction);
    process.exit(0);
  });
};
