import { logger } from '#logger';

import { composePromises } from '#utils/promises.js';

export const createService = ({ functions, service }) =>
  composePromises([
    () => Promise.resolve(logger.info(`Requesting ${service}`)),

    composePromises(functions),

    response => {
      if (response.ok) {
        logger.info({ msg: `Success ${service}`, resData: response.data });
      } else {
        logger.info({ msg: `Error ${service}`, resData: response.data });
      }

      return response.data;
    }
  ])().catch(error => {
    logger.error({ msg: `Error ${service}`, error });

    return Promise.reject(error);
  });
