/* eslint-disable id-length */
import { logger } from '#logger';

import { getAllPjnCases, getPJNFilePageId, importPjnDetailIfNeeded } from './files.js';
import { requestWithLogin } from './pjn.js';
import { getLoggedPublicPjnPageThen } from './publicFiles.js';

import {
  PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL,
  PJN_LIMIT_OF_PROMISE_RETRIES
} from '#constants/pjn/files.js';
import { searchQueryForCases } from '#mappers/legalCases.js';
import LegalCase, { convertCaseToDotNotation } from '#models/cases.js';
import {
  filterFavoritePJNFilesRequest,
  getPjnFavoriteFileRequest,
  getPjnFilesFavoritePageRequest,
  getPjnFilesFirstPageRequest,
  markAsFavoriteRequest
} from '#scrapers/pjn/pjn.js';
import { currentDate } from '#utils/date/index.js';
import { FAVORITES_TABLE_ID_SELECTOR, FAVORITES_TABLE_PAGE_NUMBER_SELECTOR } from '#selectors/pjn/files.js';
import { findOneEntityAndInsertIfNotExists } from '#utils/mongoose.js';
import { convertToDotNotation } from '#utils/object/index.js';
import {
  retryPromiseNTimes,
  composePromises,
  parallelSettledTasksWithLimit,
  delay
} from '#utils/promises.js';
import { createPublicAndFavoriteCredential } from '#models/casesCredential.js';
import Workspace, { getPublicCredentials } from '#models/workspaces.js';
import { isEmpty } from '#utils/array/index.js';
import { mapFileToPjnId } from '#mappers/pjn/files.js';
import { SECONDS } from '#constants/time.js';

export const requestStartsByGettingFavoritePjnFilePage = nextSteps => (pjnFile, user, credential) =>
  retryPromiseNTimes(
    requestWithLogin(({ response, client }) => {
      console.log('requestWithLogin ');
      return composePromises([
        () => getPjnFilesFirstPageRequest({ response, client }),
        () => getPjnFilesFavoritePageRequest({ response, client }),
        firstPageResponse =>
          // sospecho
          filterFavoritePJNFilesRequest({
            filters: getPJNFilePageId(pjnFile),
            client,
            response: firstPageResponse
          }),
        filterResponse => {
          console.log(
            '👉 URL final tras filterFavoritePJNFilesRequest:',
            filterResponse?.request?.res?.responseUrl
          );
          console.log('📄 Status:', filterResponse?.status);
          return getPjnFavoriteFileRequest({ client, response: filterResponse, pjnFile });
        },
        ...nextSteps(client, response)
      ])();
    })(user, credential.id),
    console.error('Post filterFavoritePJNFilesRequest'),
    PJN_LIMIT_OF_PROMISE_RETRIES
  ).catch(err => {
    logger.error(`Error getting favorite file: ${mapFileToPjnId(pjnFile)}`);
    logger.error(err);
    return Promise.reject(err);
  });

const createOrUpdateFavoritePublicPJNFile =
  (user, credential, timeStamp, totalCases) => (aCase, index) => async () => {
    logger.info(
      `creating or updating favorite public case ${aCase.caseType.typeFields.number}: ${
        index + 1
      } of ${totalCases}`
    );
    await delay(2 * SECONDS);
    const credentialToAdd = createPublicAndFavoriteCredential(credential, timeStamp);
    const legalCase = new LegalCase({
      ...aCase,
      credentials: [credentialToAdd]
    });
    const newLegalCaseDottedFields = convertCaseToDotNotation(legalCase);
    const updatedDottedFields = convertToDotNotation(aCase);
    const searchQuery = searchQueryForCases(legalCase);
    await findOneEntityAndInsertIfNotExists(LegalCase, searchQuery, newLegalCaseDottedFields, null, true);
    await LegalCase.updateMany(searchQuery, updatedDottedFields).lean();
    await LegalCase.updateMany(
      { ...searchQuery, credentials: { $elemMatch: { id: credential.id } } },
      { $set: { 'credentials.$.lastSeenAsFavorite': timeStamp } }
    ).lean();
    return composePromises([
      () =>
        LegalCase.exists({
          ...searchQuery,
          credentials: { $elemMatch: { id: credentialToAdd.id, isMarkedAsFavorite: { $ne: true } } }
        }),
      foundCase =>
        foundCase
          ? logger.info('Legal case already exists with same credential and is related')
          : Promise.resolve(),
      () =>
        LegalCase.updateMany(
          { ...searchQuery, 'credentials.id': { $ne: credentialToAdd.id } },
          {
            $addToSet: { credentials: credentialToAdd }
          }
        ).lean(),
      () => ({ message: `Case ${aCase.caseType.typeFields.number} created or updated` })
    ])();
  };

export const getAllFavoritePJNCases = ({ credentialId, client }) =>
  getAllPjnCases({
    credentialId,
    client,
    tableIdSelector: FAVORITES_TABLE_ID_SELECTOR,
    tablePageNumberSelector: FAVORITES_TABLE_PAGE_NUMBER_SELECTOR,
    searchingFavorites: true
  });

export const importFavoritePublicPJNFiles = ({
  response,
  client,
  user,
  timeStamp,
  credentialId,
  credential
}) =>
  composePromises([
    () => getPjnFilesFirstPageRequest({ response, client }),
    () => getPjnFilesFavoritePageRequest({ response, client }),
    getAllFavoritePJNCases({ credentialId, client }),
    cases =>
      logger.info(`Favorite cases found: ${cases.length}`) ||
      parallelSettledTasksWithLimit(
        cases.map((aCase, index) =>
          createOrUpdateFavoritePublicPJNFile(user, credential, timeStamp, cases.length)(aCase, index)
        ),
        4,
        `importFavoritePublicPJNFiles for credential: ${credentialId}`
      )
  ])();

export const markFileAsFavorite = (user, credentialId) => pjnFile =>
  logger.info(`Marking file as favorite: ${pjnFile.id}`) ||
  getLoggedPublicPjnPageThen(client => [
    response => markAsFavoriteRequest({ response, client, pjnFile, credentialId })
  ])(credentialId, pjnFile, user);

const searchQueryForUnmarkedFavoriteFiles = (timeStamp, credentialId) => ({
  credentials: { $elemMatch: { id: credentialId, isPublic: true, lastSeenAsFavorite: { $ne: timeStamp } } },
  isImported: false
});

const updateWorkspacePublicCases = (searchQuery, workspaceId) => async () => {
  const workspace = await Workspace.findById(workspaceId);
  const publicCasesOfWorkspace = workspace.publicCases.map(aCase => aCase.toString());
  return composePromises([
    () => LegalCase.find(searchQuery),
    cases =>
      cases.filter(
        aCase =>
          publicCasesOfWorkspace.includes(aCase.id.toString()) &&
          isEmpty(getPublicCredentials(workspace, aCase.credentials))
      ),
    toRemoveCases =>
      Workspace.findByIdAndUpdate(workspaceId, {
        $pull: { publicCases: { $in: toRemoveCases.map(aCase => aCase.id) } }
      })
  ])();
};

const checkFavoriteStateOfPublicFiles = (timeStamp, lawyer, credentialId) => {
  const searchQuery = searchQueryForUnmarkedFavoriteFiles(timeStamp, credentialId);
  return composePromises([
    () => LegalCase.updateMany(searchQuery, { $pull: { credentials: { id: credentialId } } }),
    updateWorkspacePublicCases(searchQuery, lawyer.workspace),
    () => LegalCase.deleteMany({ credentials: { $size: 0 } }),
    () =>
      LegalCase.find({
        ...searchQuery,
        isImported: true,
        'caseType.typeFields.actionsImported': true,
        'caseType.typeFields.notesImported': true
      }),
    casesToMarkAsFavorite => Promise.all(casesToMarkAsFavorite.map(markFileAsFavorite(lawyer, credentialId)))
  ])();
};

const importPJNDetailOfPublicFiles = (lawyer, credentialId) =>
  composePromises([
    () => LegalCase.find({ credentials: { $elemMatch: { id: credentialId, isPublic: true } } }),
    cases =>
      !isEmpty(cases) &&
      parallelSettledTasksWithLimit(
        cases.map(legalCase => () => importPjnDetailIfNeeded(legalCase, lawyer, true, credentialId)),
        PJN_LIMIT_OF_PROMISES_RUNNING_IN_PARALLEL,
        `importPJNDetailOfPublicFiles for credential: ${credentialId}`
      )
  ])();

export const updateFavoritePJNFiles = (response, client, lawyer, credential) => {
  const timeStamp = currentDate();
  return composePromises([
    () =>
      importFavoritePublicPJNFiles({
        response,
        client,
        user: lawyer,
        timeStamp,
        credentialId: credential.id,
        credential
      }),
    () => checkFavoriteStateOfPublicFiles(timeStamp, lawyer, credential.id),
    () => importPJNDetailOfPublicFiles(lawyer, credential.id)
  ])();
};
