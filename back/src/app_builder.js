/* eslint-disable import/no-extraneous-dependencies */

import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import qs from 'qs';
import * as Sentry from '@sentry/node';

import { createRequestId } from './middlewares/logger.js';
import { httpLogger } from './logger.js';

import '#config/dotenv.js';
import '#config/i18n.js';
import initRoutes from '#routes/index.js';
import { initSentry } from '#config/sentry.js';

const app = express();

app.set('query parser', str => qs.parse(str, { depth: 10 }));
initSentry(app);

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.tracingHandler());

app.use(bodyParser.json({ limit: '50mb' }));
app.use(cors());
app.use(createRequestId);
app.use(httpLogger);

initRoutes(app);
app.use(Sentry.Handlers.errorHandler());

export default app;
