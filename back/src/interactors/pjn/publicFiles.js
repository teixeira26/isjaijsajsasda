import { logger } from '#logger';

import { requestWithLogin, requestWithoutLogin } from './pjn.js';
import { associateCredentialToFile } from './files.js';

import { CASE_SEARCH_RESULTS } from '#constants/cases.js';
import {
  JURISDICTION_VALUES,
  PJN_CASE_NUMBER_LENGTH,
  PJN_HOME_GOOGLE_CAPTCHA_KEY,
  PJN_PUBLIC_FILES_SEARCH_PAGE,
  PJN_PUSHER_PUBLIC_SEARCH_EVENT
} from '#constants/pjn/files.js';
import RequestError from '#errors/request.js';
import { mapPJNSearchPublicFile, searchQueryForCases } from '#mappers/legalCases.js';
import { getPJNPublicFileRequestData, getPublicPjnFields } from '#mappers/pjn/publicFiles.js';
import LegalCase, { convertCaseToDotNotation, createPublicLegalCase } from '#models/cases.js';
import { PUBLIC_FILE_NOT_FOUND, PUBLIC_FILE_RESPONSE_MSG_REGEX } from '#regex/pjn/publicFiles.js';
import { getPjnFilesFirstPageRequest, getPJNHomeRequest } from '#scrapers/pjn/pjn.js';
import { solveCaptcha } from '#services/2captcha.js';
import { userPusherChannel, pusherClient } from '#services/pusher.js';
import { findOneEntityAndUpdate } from '#utils/mongoose.js';
import { convertToDotNotation } from '#utils/object/index.js';
import { composePromises } from '#utils/promises.js';
import { getMatchedString, stringMatchesRegex } from '#utils/regex.js';
import { postWithSession } from '#utils/request.js';
import { getOldCookies } from '#utils/scraping.js';
import { getNumberWithLength } from '#utils/string/index.js';
import Credential from '#models/systemCredential.js';
import { createPublicCredential } from '#models/casesCredential.js';
import Workspace, { allPublicCredentials, filterCredentials } from '#models/workspaces.js';
import { isEmpty } from '#utils/array/index.js';

const getPublicPJNFilePage = async (response, client, number, year, jurisdiction) => {
  const captcha = await solveCaptcha(PJN_HOME_GOOGLE_CAPTCHA_KEY, PJN_PUBLIC_FILES_SEARCH_PAGE);
  return postWithSession({
    client,
    url: PJN_PUBLIC_FILES_SEARCH_PAGE,
    data: getPJNPublicFileRequestData({
      response,
      number,
      year,
      jurisdiction,
      captchaResponse: captcha.text
    }),
    cookies: getOldCookies(response.config)
  });
};

const splitPjnNumber = pjnFile => pjnFile.caseType.typeFields.number.split('/');

export const getLoggedPublicPjnPageThen = nextActions => (credentialId, pjnFile, user) =>
  requestWithLogin(({ response, client }) =>
    composePromises([
      () => getPjnFilesFirstPageRequest({ response, client }),
      firstResponse => getPJNHomeRequest(client, firstResponse),
      homeResponse =>
        getPublicPJNFilePage(
          homeResponse,
          client,
          splitPjnNumber(pjnFile)[0],
          splitPjnNumber(pjnFile)[1],
          JURISDICTION_VALUES[pjnFile.caseType.typeFields.jurisdiction]
        ),
      ...nextActions(client, response)
    ])()
  )(user, credentialId)();

export const publicFileRequest = (number, year, jurisdiction) =>
  requestWithoutLogin((response, client) =>
    getPublicPJNFilePage(response, client, number, year, jurisdiction)
  )();

const createLegalCase = async (response, user, workspace) => {
  const fields = createPublicLegalCase(getPublicPjnFields(response), user);
  // Chooses a random credential of the user
  const userCredential = await Credential.findOne({ lawyers: user.id });
  const credential = userCredential || (await Credential.findOne({ _id: { $in: workspace?.credentials } }));
  const publicCredential = createPublicCredential(credential.id);
  const aCase = new LegalCase({ ...fields, credentials: [publicCredential] });
  const searchQuery = searchQueryForCases(aCase);
  const dottedFieldsOfCase = convertCaseToDotNotation(aCase);
  const dottedFields = convertToDotNotation(fields);
  const legalCaseExists = await LegalCase.exists(searchQuery);
  return composePromises([
    () => findOneEntityAndUpdate(LegalCase, searchQuery, legalCaseExists ? dottedFields : dottedFieldsOfCase),
    legalCase => associateCredentialToFile(legalCase, credential, true),
    () => LegalCase.findOne({ ...searchQuery, 'credentials.id': credential.id })
  ])();
};

const createLegalCaseIfFound = (response, user, workspace) => {
  const infoMessage = getMatchedString(response.data, PUBLIC_FILE_RESPONSE_MSG_REGEX);
  if (stringMatchesRegex(infoMessage, PUBLIC_FILE_NOT_FOUND)) {
    return Promise.reject(
      new RequestError({ code: 404, message: 'Public File Not Found', internalCode: '1144' })
    );
  }
  return createLegalCase(response, user, workspace);
};

const searchPublicFileWithRequest = ({ number, year, jurisdiction, user, workspace }) =>
  composePromises([
    () => publicFileRequest(number, year, jurisdiction),
    response => createLegalCaseIfFound(response, user, workspace)
  ])();

const hasAnyCredentialAssociated = (workspace, foundLegalCase) =>
  !isEmpty(filterCredentials(workspace, foundLegalCase?.credentials || []));

const searchCase = (number, year, jurisdiction, user) =>
  composePromises([
    () => Workspace.findOne(user.workspace),
    workspace =>
      logger.info({ number, year, jurisdiction }, 'Searching public file') ||
      LegalCase.findOne({
        'caseType.typeFields.number': `${getNumberWithLength(number, PJN_CASE_NUMBER_LENGTH)}/${year}`,
        'caseType.typeFields.jurisdiction': Object.keys(JURISDICTION_VALUES)[jurisdiction]
      }).then(foundLegalCase => [workspace, foundLegalCase]),
    ([workspace, foundLegalCase]) =>
      foundLegalCase && !foundLegalCase.isArchived && hasAnyCredentialAssociated(workspace, foundLegalCase)
        ? Promise.resolve(foundLegalCase)
        : searchPublicFileWithRequest({ number, year, jurisdiction, user, workspace })
  ])();

const getResultStatusWhenPublic = (legalCase, workspace) =>
  workspace.publicCases.includes(legalCase.id)
    ? CASE_SEARCH_RESULTS.PUBLIC_AND_ADDED
    : CASE_SEARCH_RESULTS.PUBLIC;

const getResultStatus = (legalCase, workspace) =>
  allPublicCredentials(workspace, legalCase.credentials)
    ? getResultStatusWhenPublic(legalCase, workspace)
    : CASE_SEARCH_RESULTS.RELATED;

export const searchPublicPjnLegalCase = (number, year, jurisdiction, user) =>
  composePromises([
    () => searchCase(number, year, jurisdiction, user),
    legalCase => Workspace.findOne(user.workspace).then(workspace => [legalCase, workspace]),
    ([legalCase, workspace]) =>
      pusherClient.trigger(userPusherChannel(user), PJN_PUSHER_PUBLIC_SEARCH_EVENT, {
        pjnFile: mapPJNSearchPublicFile(legalCase, workspace),
        searchValue: { number, year, jurisdiction },
        resultStatus: getResultStatus(legalCase, workspace)
      })
  ])().catch(
    err =>
      logger.error(err) ||
      pusherClient.trigger(userPusherChannel(user), PJN_PUSHER_PUBLIC_SEARCH_EVENT, {
        resultStatus: CASE_SEARCH_RESULTS.NOT_FOUND,
        searchValue: { number, year, jurisdiction }
      })
  );

export const getSearchResponseMessage = (number, year, jurisdiction) =>
  `Searching for file ${number}/${year} with jurisdiction ${Object.keys(JURISDICTION_VALUES)[jurisdiction]}`;
