import { load as cheerioLoad } from 'cheerio';

import { PJN_LOGIN_PAGE } from '#constants/pjn/pjn.js';
import {
  getPjnFavFilterRequestData,
  getPjnFilterFilesRequestData,
  leaveNoteRequestData,
  mapFileToPjnId,
  markAsFavoriteRequestData
} from '#mappers/pjn/files.js';
import { getWithSession, postWithSession } from '#utils/request.js';
import {
  getAllCookies,
  getInnerHTML,
  getOldCookies,
  getResponseElementBySelector,
  getResponseElementsBySelector,
  mapHeaderToCookies
} from '#utils/scraping.js';
import { fromBase64, replaceAll } from '#utils/string/index.js';
import {
  PJN_FAVORITE_FILES_PAGE,
  PJN_FILES_PAGE,
  PJN_FILE_DETAILS_PAGE,
  PJN_PUBLIC_FILES_SEARCH_PAGE
} from '#constants/pjn/files.js';
import {
  FILES_FORM_ID_SELECTOR,
  FILE_DETAIL_ID_SELECTOR,
  FILE_ID_COLLAPSED_SELECTOR,
  FILE_ID_SELECTOR,
  LEAVE_NOTE_FORM_ID,
  FILE_MATCHED_ROWS_SELECTOR,
  FAVORITES_MATCHED_ROWS_SELECTOR,
  FAVORITE_IMAGE_SELECTOR
} from '#selectors/pjn/files.js';
import { getMatchedString } from '#utils/regex.js';
import { FILE_ID_REGEX } from '#regex/pjn/files.js';
import { getPjnVinculatedFilesRequestData } from '#mappers/pjn/vinculatedFiles.js';
import { getFieldIfExists } from '#utils/object/index.js';
import LegalCase from '#models/cases.js';
import FileNotFoundError from '#errors/fileNotFoundError.js';
import { getPjnFavoriteFileDetail, getPjnFileDetail } from '#mappers/pjn/pjnFiles.js';

const getLoginURL = ({ sessionCode, clientId, tabId }) =>
  `https://sso.pjn.gov.ar/auth/realms/pjn/login-actions/authenticate?session_code=${sessionCode}&execution=83125793-63ba-4012-8af9-afb1d46b9fe4&client_id=${clientId}&tab_id=${tabId}`;

export const getPJNHomeRequest = (client, response) => {
  const cookies = response && getOldCookies(response.config);
  return getWithSession({
    url: PJN_PUBLIC_FILES_SEARCH_PAGE,
    client,
    ...getFieldIfExists(cookies, 'cookies')
  });
};

export const pjnLoginRequest =
  ({ username, password }, avoidLoginRedirection, client) =>
  ({ cookies, sessionCode, clientId, tabId }) =>
    postWithSession({
      url: getLoginURL({ sessionCode, clientId, tabId }),
      data: { username, password: fromBase64(password) },
      cookies: mapHeaderToCookies(cookies),
      client,
      ...(avoidLoginRedirection ? { maxRedirects: 0 } : {})
    });

export const getPjnLoginPageRequest = ({ client }) => getWithSession({ url: PJN_LOGIN_PAGE, client });

export const getPjnVinculatedFilesRequest = ({ client, response }) => {
  const data = cheerioLoad(response.data);
  // console.log(response.data);
  const fileIdElement = getResponseElementBySelector(response, FILE_ID_SELECTOR, data);
  const fileIdCollapsedElement = getResponseElementBySelector(response, FILE_ID_COLLAPSED_SELECTOR, data);

  // Chequeo de existencia
  if (!fileIdElement || !fileIdCollapsedElement) {
    console.warn('No se encontraron elementos necesarios para expedientes vinculados. Skipping...');
    return Promise.resolve(null);
  }

  const fileId = fileIdElement.attribs.value;
  const fileIdCollapsed = fileIdCollapsedElement.attribs.name;

  const postData = getPjnVinculatedFilesRequestData({ response, fileId, fileIdCollapsed, data });

  return postWithSession({
    url: PJN_FILE_DETAILS_PAGE,
    data: postData,
    client
  });
};

const filterRequest = ({ response, client, filters, url, getRequestData }) => {
  const formElement = getResponseElementBySelector(response, FILES_FORM_ID_SELECTOR);
  if (!formElement) {
    console.warn('No se encontró el formulario con el selector:', FILES_FORM_ID_SELECTOR);
    return Promise.resolve(null);
  }
  const formId = formElement.attribs.id;
  return postWithSession({
    url,
    cookies: getOldCookies(response.config),
    data: getRequestData({ formId, filters, response }),
    client
  });
};

export const filterPJNFilesRequest = ({ response, client, filters }) => {
  console.log('1');
  filterRequest({
    response,
    client,
    filters,
    url: PJN_FILES_PAGE,
    getRequestData: getPjnFilterFilesRequestData
  });
};

export const filterFavoritePJNFilesRequest = ({ response, client, filters }) => {
  console.log('2');
  const result = filterRequest({
    response,
    client,
    filters,
    url: PJN_FAVORITE_FILES_PAGE,
    getRequestData: getPjnFavFilterRequestData
  });

  result.then(res => {
    console.log(' Resultado de filterRequest:OK');
  });
  console.log(result);

  return result;
};

export const getPjnFilesFirstPageRequest = ({ response, client }) => {
  const cookies = getAllCookies(response);
  return getWithSession({
    url: PJN_FILES_PAGE,
    cookies,
    client
  });
};

export const getPjnFilesFavoritePageRequest = ({ response, client }) => {
  const cookies = getAllCookies(response);
  return getWithSession({
    url: PJN_FAVORITE_FILES_PAGE,
    cookies,
    client
  });
};

const getFileId = (response, pjnFile, matchedRowsSelector) => {
  console.log('🔍 Iniciando getFileId...');
  console.log('📦 pjnFile:', JSON.stringify(pjnFile, null, 2));
  const expectedId = mapFileToPjnId(pjnFile);
  console.log('🔍 ID esperado (mapFileToPjnId):', expectedId);

  const matchedFileRows = getResponseElementsBySelector(response, matchedRowsSelector);
  console.log(`🔍 Filas encontradas con selector [${matchedRowsSelector}]:`, matchedFileRows.length);

  matchedFileRows.forEach((row, i) => {
    const html = getInnerHTML(row);
    console.log(`🧪 [${i}] HTML sin espacios:`, replaceAll(html, ' ', ''));
  });

  const matchedFileRowIndex = matchedFileRows.findIndex(fileRow => {
    const html = getInnerHTML(fileRow);
    const cleanedHtml = replaceAll(html, ' ', '');
    console.log(`🤖 Comparando "${cleanedHtml}" === "${expectedId}"`);
    return cleanedHtml === expectedId;
  });

  console.log('🔢 Índice encontrado:', matchedFileRowIndex);

  if (matchedFileRowIndex === -1) {
    console.error('❌ No se encontró fila que coincida con el expediente esperado');
    throw new FileNotFoundError(`File not found in page: ${expectedId}`);
  }

  const fileIdRows = getResponseElementsBySelector(response, FILE_DETAIL_ID_SELECTOR);
  console.log(`📌 Filas con selector de onclick [${FILE_DETAIL_ID_SELECTOR}]:`, fileIdRows.length);

  const selectedRow = fileIdRows[matchedFileRowIndex];
  if (!selectedRow) {
    console.error('❌ No se encontró el row correspondiente al índice:', matchedFileRowIndex);
    throw new Error('No se encontró la fila correspondiente en fileIdRows');
  }

  const onclick = selectedRow.attribs?.onclick;
  console.log('🧩 onclick encontrado:', onclick);

  if (!onclick) {
    console.error('❌ El atributo onclick está vacío o no existe');
    throw new Error('onclick attribute is missing');
  }

  const match = getMatchedString(onclick, FILE_ID_REGEX);
  console.log('🎯 ID extraído con regex:', match);
  return match;
};

export const getFileRequest =
  (matchedRowsSelector, url, getFileDetail) =>
  ({ client, response, pjnFile }) => {
    console.log('🚀 Iniciando getFileRequest...');
    console.log('📄 URL destino:', url);
    console.log('📁 ID de expediente:', pjnFile?.id);
    console.log('📁 Número de expediente:', mapFileToPjnId(pjnFile));

    try {
      // console.log('❌response', response);
      // console.log('❌response.config', response.config);
      
      if (!response || !response.config) {
        console.error('❌ response o response.config no están definidos');
        throw new Error('response o response.config no están definidos');
      }

      const cookies = getOldCookies(response.config);
      console.log('🍪 Cookies extraídas:', cookies);

      const fileId = getFileId(response, pjnFile, matchedRowsSelector);
      console.log('🆔 fileId obtenido desde getFileId:', fileId);

      const postData = getFileDetail({ fileId, response });
      console.log('📤 Payload generado por getFileDetail:', postData);

      return postWithSession({
        url,
        cookies,
        data: postData,
        client
      }).catch(error => {
        console.error('❌ Error en postWithSession dentro de getFileRequest:', error);
        throw error;
      });
    } catch (err) {
      console.error('Error atrapado:', err);
      throw err;
    }
  };

export const getPjnFileRequest = getFileRequest(FILE_MATCHED_ROWS_SELECTOR, PJN_FILES_PAGE, getPjnFileDetail);
export const getPjnFavoriteFileRequest = ({ client, response, pjnFile }) => {
  if (!response || !response.data) {
    console.warn('Respuesta inválida en getPjnFavoriteFileRequest:', response);
    return Promise.reject(new Error('Invalid response object'));
  }

  const data = cheerioLoad(response.data);
  const matchedElements = data(FAVORITES_MATCHED_ROWS_SELECTOR);

  if (!matchedElements || matchedElements.length === 0) {
    console.warn(`⚠️ No se encontraron filas favoritas con el selector ${FAVORITES_MATCHED_ROWS_SELECTOR}`);
    return Promise.reject(new Error('No se encontraron filas de expediente favorito'));
  }

  // logueamos los valores que luego se usarán para extraer el "onclick"
  matchedElements.each((i, el) => {
    console.log(`🧪 [${i}] Texto:`, data(el).text().trim());
    console.log(`🧪 [${i}] HTML:`, data(el).html());
  });
  console.log('FAVORITES_MATCHED_ROWS_SELECTOR', FAVORITES_MATCHED_ROWS_SELECTOR);
  console.log('PJN_FAVORITE_FILES_PAGE', PJN_FAVORITE_FILES_PAGE);
  
  return getFileRequest(
    FAVORITES_MATCHED_ROWS_SELECTOR,
    PJN_FAVORITE_FILES_PAGE,
    getPjnFavoriteFileDetail
  )({ client, response, pjnFile });
};

export const leaveNoteRequest = ({ response, client }) => {
  const leaveNoteFormId = getResponseElementBySelector(response, LEAVE_NOTE_FORM_ID)?.attribs?.id;
  return leaveNoteFormId
    ? postWithSession({
        url: PJN_FILE_DETAILS_PAGE,
        data: leaveNoteRequestData({ formId: leaveNoteFormId, response }),
        client
      })
    : Promise.reject(new Error('You cannot leave a note in this file'));
};

const updateToFavorite = ({ pjnFile, credentialId }) =>
  LegalCase.findOneAndUpdate(
    {
      _id: pjnFile.id,
      'credentials.id': credentialId
    },
    {
      $set: { 'credentials.$.isMarkedAsFavorite': true }
    }
  );

export const markAsFavoriteRequest = async ({ response, client, pjnFile, credentialId }) => {
  const favoriteClass = getResponseElementBySelector(response, FAVORITE_IMAGE_SELECTOR)?.attribs?.class;
  if (favoriteClass === 'fa fa-star-o') {
    await postWithSession({
      client,
      url: PJN_FILE_DETAILS_PAGE,
      data: markAsFavoriteRequestData({ response }),
      cookies: getOldCookies(response.config)
    });
  }
  await updateToFavorite({ pjnFile, credentialId });
  return Promise.resolve(response);
};
