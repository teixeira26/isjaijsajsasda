import { PJN_INVALID_CREDENTIAL_ERROR } from '#errors/pjn.js';
import Credential from '#models/systemCredential.js';
import {
  PJN_CLIENT_ID_REGEX,
  PJN_LOGIN_ERROR_REGEX,
  PJN_SESSION_CODE_REGEX,
  PJN_TAB_ID_REGEX
} from '#regex/pjn/pjn.js';
import { composePromises } from '#utils/promises.js';
import { getMatchedString } from '#utils/regex.js';
import { createCookieJarClient } from '#utils/request.js';
import { getResponseElementById, getResponseElementsByName } from '#utils/scraping.js';
import { PJN_LIMIT_OF_PAGES_REQUESTED, PJN_WAIT_TIME_BETWEEN_PROMISES } from '#constants/pjn/files.js';
import {
  getPjnFilesFirstPageRequest,
  getPJNHomeRequest,
  getPjnLoginPageRequest,
  pjnLoginRequest
} from '#scrapers/pjn/pjn.js';
import { getPjnUserPageRequest } from '#scrapers/pjn/users.js';
import { FULL_NAME_SELECTOR } from '#selectors/pjn/users.js';

export const getViewState = (response, data) => {
  const viewStateElement = getResponseElementsByName(response, 'javax.faces.ViewState', data)[0];
  const viewState = viewStateElement?.attribs?.value;
  if (!viewState) {
    console.warn('getViewState: No viewState found in response', {
      hasResponse: !!response,
      hasData: !!data,
      responseDataLength: response?.data?.length || 0
    });
  }
  return viewState;
};

const getLoginPageInfo = ({ data, headers }) => ({
  cookies: headers['set-cookie'],
  sessionCode: getMatchedString(data, PJN_SESSION_CODE_REGEX),
  clientId: getMatchedString(data, PJN_CLIENT_ID_REGEX),
  tabId: getMatchedString(data, PJN_TAB_ID_REGEX)
});

// eslint-disable-next-line id-length
const searchLoginErrorAndThrowItIfExists = ({ data }) =>
  getMatchedString(data, PJN_LOGIN_ERROR_REGEX) && Promise.reject(PJN_INVALID_CREDENTIAL_ERROR);

export const authPJN =
  (credentials, avoidLoginRedirection = false, sessionClient) =>
  () => {
    const client = sessionClient || createCookieJarClient();
    return composePromises([
      () => getPjnLoginPageRequest({ client }),
      getLoginPageInfo,
      pjnLoginRequest(credentials, avoidLoginRedirection, client),
      searchLoginErrorAndThrowItIfExists
    ])();
  };

export const requestWithLogin = actions => (user, credentialId) => async () => {
  const client = createCookieJarClient();
  const credential = await Credential.findById(credentialId);
  return authPJN(credential?.credentialType?.typeFields, true, client)().catch(err => {
    if (err?.response?.status === 302) {
      return actions({ response: err, client, user, credentialId, credential });
    }
    throw err;
  });
};

const updateCredentialFullName = credentialId => aResponse => {
  const fullName = getResponseElementById(aResponse, FULL_NAME_SELECTOR)?.attribs?.value;
  return Credential.findByIdAndUpdate(credentialId, { $set: { fullName } });
};

export const updateUserCredential = (user, credentialId) =>
  requestWithLogin(({ response, client }) =>
    composePromises([
      () => getPjnFilesFirstPageRequest({ response, client }),
      () => getPjnUserPageRequest({ client }),
      updateCredentialFullName(credentialId)
    ])()
  )(user, credentialId)();

export const requestWithoutLogin = actions => () => {
  const client = createCookieJarClient();
  return getPJNHomeRequest(client).then(response => actions(response, client));
};

export const getPjnWaitTimeBetweenPromises = (
  numberOfPages,
  pageLimit = PJN_LIMIT_OF_PAGES_REQUESTED,
  waitTime = PJN_WAIT_TIME_BETWEEN_PROMISES
) => numberOfPages > pageLimit && waitTime;
