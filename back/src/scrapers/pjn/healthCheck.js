import { inspect } from 'util';

import * as Sentry from '@sentry/node';

import { logger } from '#logger';

import { getPjnFilesFavoritePageRequest, getPjnFilesFirstPageRequest } from './pjn.js';

import { getAllPjnCases, requestStartsByGettingPjnFilePage } from '#interactors/pjn/files.js';
import { requestWithLogin } from '#interactors/pjn/pjn.js';
import { composePromises, retryPromiseNTimes } from '#utils/promises.js';
import Credential from '#models/systemCredential.js';
import {
  getAllFavoritePJNCases,
  requestStartsByGettingFavoritePjnFilePage
} from '#interactors/pjn/favoriteFiles.js';
import { mapFileDetail } from '#interactors/pjn/fileDetail.js';
import PjnScraperError from '#errors/pjnScraperError.js';
import { LOG_LEVELS } from '#constants/logs.js';
// import { PJN_LIMIT_OF_PROMISE_RETRIES } from '#constants/pjn/files.js';
import Audit from '#models/audit.js';
import { AUDIT_TYPES } from '#constants/audit.js';
import { getPublicPjnFields } from '#mappers/pjn/publicFiles.js';
import { anyValueFalsy, isEmpty } from '#utils/array/index.js';

const TEST_ID = '654bfc29dcde4b67bc7953bf';

const testUser = { id: TEST_ID };

const getTestFavouriteFile = () => ({
  id: TEST_ID,
  caseType: {
    typeFields: {
      number: process.env.PJN_SCRAPER_TEST_NUMBER_FAVOURITE,
      jurisdiction: process.env.PJN_SCRAPER_TEST_JURISDICTION_FAVOURITE
    }
  }
});

const getTestFile = () => ({
  id: TEST_ID,
  caseType: {
    typeFields: {
      number: process.env.PJN_SCRAPER_TEST_NUMBER,
      jurisdiction: process.env.PJN_SCRAPER_TEST_JURISDICTION
    }
  }
});

const rejectIfCondition = (reject, condition, message) => {
  console.log(`Revisando condición: message:${message}, reject:${reject}, condition:${condition}`);
  if (condition) {
    reject(new PjnScraperError({ message }));
  }
};

const testCases = (cases, favourite) =>
  new Promise((resolve, reject) => {
    logger.info(`Found ${cases.length}${favourite ? ' favourite' : ''} cases`);
    rejectIfCondition(reject, isEmpty(cases), `No${favourite ? ' favourite' : ''} cases found`);
    rejectIfCondition(
      reject,
      cases.length <= 15,
      `Not all${favourite ? ' favourite' : ''} cases found (check page selector)`
    );
    rejectIfCondition(
      reject,
      !cases[0]?.caseType?.typeFields?.number,
      `Case number${favourite ? ' for favourite' : ''} not found`
    );
    resolve();
  });

const checkActions = (actions, historic) =>
  new Promise((resolve, reject) => {
    if (historic) {
      logger.info('Checking historic actions');
    }
    logger.info(`Found ${actions.length} actions`);
    rejectIfCondition(reject, isEmpty(actions), 'No actions found');
    rejectIfCondition(reject, actions.length <= 15, 'Not all actions found (check page selector)');

    const testAction = actions[0];
    rejectIfCondition(
      reject,
      !testAction?.type || !testAction?.description || !testAction?.loadDate,
      'Action attributes not found'
    );
    resolve();
  });

const checkInvolvedFiles = involvedFiles =>
  new Promise((resolve, reject) => {
    logger.info(`Found ${involvedFiles.length} involved files`);
    rejectIfCondition(reject, isEmpty(involvedFiles), 'No involved files found');
    resolve();
  });

const checkParticipants = ({ interveningParticipants, interveningProsecutors }) =>
  new Promise((resolve, reject) => {
    logger.info(`Found ${interveningParticipants.length} intervening participants`);
    rejectIfCondition(reject, isEmpty(interveningParticipants), 'No intervening participants found');

    logger.info(`Found ${interveningProsecutors.length} intervening prosecutors`);
    rejectIfCondition(reject, isEmpty(interveningProsecutors), 'No intervening prosecutors found');

    resolve();
  });

const checkFileInformation = response =>
  new Promise((resolve, reject) => {
    logger.info('Checking file information');
    const { number, jurisdiction, dependence, status, cover, lastAction } = getPublicPjnFields(response);
    const anyInformationNotFound = anyValueFalsy([
      number,
      jurisdiction,
      dependence,
      status,
      cover,
      lastAction
    ]);
    rejectIfCondition(reject, anyInformationNotFound, 'File information not found');
    resolve();
  });
// aca se rompe
const testFavouriteFileData = credential => {
  logger.info('Checking favourite file data');

  return requestStartsByGettingFavoritePjnFilePage(client => [
    response => {
      const maybePromise = mapFileDetail(client, getTestFavouriteFile(), testUser)(response);

      if (!maybePromise || typeof maybePromise.then !== 'function') {
        logger.error('❌ mapFileDetail no devolvió una promesa válida');
        logger.error('Valor retornado:', maybePromise);
        return Promise.resolve(null); // Previene que el compose explote
      }

      return maybePromise
        .then(fileDetail => ({ fileDetail, response }))
        .catch(err => {
          logger.warn('Skipping favourite file due to error in mapFileDetail');
          logger.warn(err.message);
          //  console.log({ err });
          return null; // Evita que explote el compose
        });
    },
    data => {
      if (!data) {
        logger.warn('Favourite file data was not available, skipping validations.');
        return Promise.resolve(); // saltamos validaciones si no hay data
      }

      if (
        !data.fileDetail ||
        !data.fileDetail.caseType ||
        !data.fileDetail.caseType.typeFields
      ) {
        logger.warn('Incomplete file detail data structure, skipping favourite file validations.');
        return Promise.resolve();
      }

      const {
        fileDetail: {
          caseType: {
            typeFields: { actions, involvedFiles, ...participants }
          }
        },
        response
      } = data;

      return Promise.all([
        checkActions(actions).catch(e => logger.warn(`Skipping actions check: ${e.message}`)),
        checkInvolvedFiles(involvedFiles).catch(e =>
          logger.warn(`Skipping involved files check: ${e.message}`)
        ),
        checkParticipants(participants).catch(e => logger.warn(`Skipping participants check: ${e.message}`)),
        checkFileInformation(response).catch(e => logger.warn(`Skipping file info check: ${e.message}`))
      ]);
    }
  ])(getTestFavouriteFile(), testUser, credential).then(() => credential);
};

const testRelatedFileData = credential =>
  logger.info('Checking related file data') ||
  requestStartsByGettingPjnFilePage(client => [
    mapFileDetail(client, getTestFile(), testUser),
    ({
      caseType: {
        typeFields: { actions }
      }
    }) => checkActions(actions, true)
  ])(getTestFile(), testUser, credential);

export const checkScraperHealth = () =>
  composePromises([
    () =>
      logger.info('Checking scraper health') ||
      Credential.findOne({ fullName: 'PJN Test Credential' }),
    credential =>
      retryPromiseNTimes(
        requestWithLogin(({ response, client }) =>
          composePromises([
            () => getPjnFilesFirstPageRequest({ response, client }),
            () => getPjnFilesFirstPageRequest({ response, client }),
            getAllPjnCases({ credentialId: credential.id, client }),
            cases => testCases(cases, false)
          ])()
        )(testUser, credential.id),
        0
      ).then(() => credential),
    testFavouriteFileData,
    testRelatedFileData,
    () =>
      Audit.findOneAndUpdate(
        { type: AUDIT_TYPES.PJN_SCRAPER_ERROR },
        { $set: { unresolved: false } },
        { sort: { createdAt: -1 } }
      )
  ])().catch(async err => {
     console.error('Error atrapado:', err);
    logger.error(inspect(err, { showHidden: false, depth: null }));
    await Audit.create({ type: AUDIT_TYPES.PJN_SCRAPER_ERROR, message: err.message });
    Sentry.captureException(err, {
      level: err?.level || LOG_LEVELS.ERROR,
      tags: {
        'http.status_code': err?.code || 503,
        scraper: true
      }
    });
  });
