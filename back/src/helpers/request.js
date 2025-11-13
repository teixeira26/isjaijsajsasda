import { inspect } from 'util';

import jsonexport from 'jsonexport';
import * as Sentry from '@sentry/node';

import { invalidCsv } from '../errors.js';

import { logger } from '#logger';

import { LOG_LEVELS } from '#constants/logs.js';
import { getRequestId } from '#utils/asyncLocalStorage.js';

export const isServerErrorResponse = res => res.statusCode >= 500;

export const isClientErrorResponse = res => res.statusCode >= 400 && res.statusCode < 500;

const setHeaders = (res, headers = {}) => Object.entries(headers).forEach(header => res.header(...header));

const setDownload = (res, file) => file && res.download(file);

const setAttachment = (res, file = undefined) => file && res.attachment(file);

export const streamRequest = ({ response, res, headers = {}, file = undefined }) => {
  setHeaders(res, headers);
  setAttachment(res, file);
  return response.pipe(res);
};

export const endRequest = ({ response = undefined, code, res, headers = {}, file = undefined }) => {
  setHeaders(res, headers);
  setAttachment(res, file);
  return response ? res.status(code).send(response) : res.status(code).end();
};

export const endRequestWithFile = ({ path, res, filename, headers = {} }) => {
  setHeaders(res, { 'Content-Disposition': `attachment; filename=${filename}`, ...headers });
  setDownload(res, path);
  return res;
};

export const callEndRequest = info => () => endRequest(info);

export const validStatusCode = code => code && code >= 200 && code < 600;

export const catchRequest = ({ err, res, message = 'Server Error', internalCode = '9999' }) => {
  const statusCode = validStatusCode(err?.code) ? err.code : 503;

  if (!err?.ignoreSentry) {
    Sentry.captureException(err, {
      level: err?.level || LOG_LEVELS.ERROR,
      tags: {
        'request.id': getRequestId(),
        'http.status_code': statusCode
      }
    });
  }

  if (statusCode === 503) {
    logger.error(inspect(err, { showHidden: false, depth: null }));
  }

  return res.status(statusCode).json([
    {
      internal_code: (err && err.internalCode) || internalCode,
      message: (err && err.message) || message
    }
  ]);
};

export const csvRequest = ({ data = [], mapper = value => value, fileName, code, res }) => {
  if (!data.length) {
    return catchRequest({
      err: invalidCsv('2038'),
      res
    });
  }

  const formattedData = data.map(mapper);

  return jsonexport(formattedData)
    .then(csv =>
      endRequest({
        response: csv,
        code,
        res,
        headers: { 'Content-type': 'text/csv' },
        attachment: fileName
      })
    )
    .catch(err =>
      catchRequest({
        err,
        res,
        message: 'error creating csv',
        internalCode: '2037'
      })
    );
};
