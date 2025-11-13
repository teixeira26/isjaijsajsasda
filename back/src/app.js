import swaggerUi from 'swagger-ui-express';

import { logger } from '#logger';

import app from './app_builder.js';
import swaggerDocument from './docs.js';
import { initDatabase } from './db.js';
import { initializeAllCrons } from './crons.js';

import '#services/rollbar.js';
import { createPusherClient } from '#services/pusher.js';
import { initMercadoPago } from '#config/mercadoPago.js';
import { agenda, defineAgendaJobs } from '#services/agenda.js';

if (process.env.NODE_ENV !== 'testing') {
  initDatabase();
  const [, , args] = process.argv;
  if (args?.includes('importer')) {
    logger.info('Initializing importer service');
    createPusherClient();
    defineAgendaJobs();
    agenda.start();
    agenda.every('30 seconds', 'import files');
    logger.info('Agenda jobs defined');
  } else {
    logger.info('Initializing backend service');
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
    initMercadoPago();
    initializeAllCrons();
    createPusherClient();
  }
}

export default app;
