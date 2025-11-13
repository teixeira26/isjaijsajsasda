import { inspect } from 'util';

import { logger } from '#logger';

export const swallowError = ({ err, message }) => {
  logger.error(message);
  logger.error(err);
  return Promise.resolve();
};

export const handleError = ({ err, message, code }) =>
  // eslint-disable-next-line prefer-promise-reject-errors
  Promise.reject({
    message,
    code,
    err
  });

export const logErrorAndReject = (error, ErrorClass) => {
  if (error?.code === 503) {
    logger.error(inspect(error, { showHidden: false, depth: null }));
  }
  return Promise.reject(new ErrorClass(error));
};
