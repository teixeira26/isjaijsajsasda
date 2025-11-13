/* eslint-disable no-empty-function */
import pino from 'pino-http';

import { getRequestId } from '#utils/asyncLocalStorage.js';
import { isTestingEnv } from '#utils/envs.js';
import { isClientErrorResponse, isServerErrorResponse } from '#helpers/request.js';
import { LOG_LEVELS } from '#constants/logs.js';

export const httpLogger = pino({
  redact: [
    'requestBody.signature',
    'responseBody.token',
    'req.headers.authorization',
    'req.body.password',
    'err.config.data'
  ],

  mixin: () => ({ requestId: getRequestId() }),

  genReqId: getRequestId,

  customReceivedMessage: req => `Received ${req.method} ${req.url}`,

  customSuccessMessage: (req, res) =>
    `${isClientErrorResponse(res) ? 'Client Error' : 'Success'} ${req.method} ${req.url}`,

  customSuccessObject: (req, res, loggableObject) => ({
    ...loggableObject,
    requestBody: isClientErrorResponse(res) ? req.body : undefined
  }),

  customErrorMessage: req => `Error ${req.method} ${req.url}`,

  customErrorObject: (req, _, loggableObject) => ({
    ...loggableObject,
    requestBody: req.body
  }),

  formatters: {
    level: (label, number) => ({ level: label, levelCode: number })
  },

  customLogLevel: (_, res, err) => {
    if (isServerErrorResponse(res) || err) {
      return LOG_LEVELS.ERROR;
    }
    return LOG_LEVELS.INFO;
  },
  transport: process.env.PRETTY_PINO
    ? {
        target: 'pino-pretty',
        options: {
          levelFirst: true,
          translateTime: true,
          colorize: true,
          include: 'level,time,requestId',
          messageFormat: '{requestId} {msg}'
        }
      }
    : undefined
});

const error = () => {};
const mockLog = () => {};

export const { logger } = isTestingEnv() ? { logger: { info: mockLog, error } } : httpLogger;
