/* eslint-disable global-require */
import dotenv from 'dotenv-flow';
dotenv.config();

import { logger } from './src/logger.js';
import app from './src/app.js';

try {
  const [, , args] = process.argv;
  const port = args?.includes('importer') ? process.env.IMPORTER_PORT || 8080 : process.env.PORT || 8080;
  app.listen(port);
  logger.info(`Listening on port ${port}`);
} catch (error) {
  logger.error(error);
}
