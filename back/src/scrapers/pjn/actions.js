import { load as cheerioLoad } from 'cheerio';

import {
  PJN_FILE_DETAILS_PAGE,
  PJN_FILE_HISTORIC_ACTIONS_PAGE,
  PJN_FILES_PAGE
} from '#constants/pjn/files.js';
import {
  getActualActionsRequestData,
  getHistoricActionsRequestData,
  getPjnActionsRequestData,
  getPjnActionsRequestDataFav
} from '#mappers/pjn/actions.js';
import { FILE_ID_COLLAPSED_SELECTOR, FILE_ID_SELECTOR } from '#selectors/pjn/files.js';
import { postWithSession } from '#utils/request.js';
import { getOldCookies, getResponseElementBySelector } from '#utils/scraping.js';
import { saveHtmlSnapshot } from '#utils/saveHtmlSnapshot.js';

export const getPjnFileActionsRequest = ({ client, response, nextButton, url = PJN_FILE_DETAILS_PAGE }) => {
  console.log('🟦 Entrando en getPjnFileActionsRequest');
  console.log(`🌐 URL destino: ${url}`);
  console.log(`📨 nextButton:\n${nextButton}`);
  saveHtmlSnapshot(response);
  const data = cheerioLoad(response.data);

  const fileId = getResponseElementBySelector(response, FILE_ID_SELECTOR, data)?.attribs?.value;
  const fileIdCollapsed = getResponseElementBySelector(response, FILE_ID_COLLAPSED_SELECTOR, data)?.attribs
    ?.name;

  console.log(`🆔 fileId: ${fileId}`);
  console.log(`🪛 fileIdCollapsed: ${fileIdCollapsed}`);
  console.log(data);

  /* if (!fileId || !fileIdCollapsed || !nextButton) {
    console.warn('⚠️ Uno o más datos requeridos están faltando para la request de acciones:');
    if (!fileId) {
      console.warn('  - ❌ fileId está undefined');
    }
    if (!fileIdCollapsed) {
      console.warn('  - ❌ fileIdCollapsed está undefined');
    }
    if (!nextButton) {
      console.warn('  - ❌ nextButton está undefined');
    }

    // Para evitar que falle en el compose con "undefined.then"
    return Promise.resolve(undefined);
  }
 */
  const postData = getPjnActionsRequestData({ fileId, fileIdCollapsed, nextButton, response });

  console.log('📤 Payload generado para postWithSession:', postData);

  return postWithSession({
    client,
    url,
    cookies: getOldCookies(response.config),
    data: postData
  });
};
export const getPjnFileActionsRequestTest = ({ client, response, nextButton, url = PJN_FILES_PAGE }) => {
  console.log('🟦 getPjnFileActionsRequestTest Entrando en getPjnFileActionsRequest');
  console.log(`🌐 URL destino: ${url}`);
  console.log(`📨 nextButton:\n${nextButton}`);
  saveHtmlSnapshot(response);

  let postData;
  try {
    postData = getPjnActionsRequestDataFav({ nextButton, response });
    console.log('📤 Payload generado para postWithSession:', postData);
  } catch (err) {
    console.error('❌ Error generando postData en getPjnFileActionsRequestTest');
    console.error(err);
    return Promise.reject(err);
  }

  try {
    return postWithSession({
      client,
      url,
      cookies: getOldCookies(response.config),
      data: postData
    });
  } catch (err) {
    console.error('❌ Error al hacer postWithSession en getPjnFileActionsRequestTest');
    console.error(err);
    return Promise.reject(err);
  }
};

export const getHistoricViewRequest = ({ client, response }) =>
  postWithSession({
    client,
    url: PJN_FILE_DETAILS_PAGE,
    cookies: getOldCookies(response.config),
    data: getHistoricActionsRequestData(response)
  });

export const getActualActionsRequest = ({ client, response }) =>
  postWithSession({
    client,
    url: PJN_FILE_HISTORIC_ACTIONS_PAGE,
    cookies: getOldCookies(response.config),
    data: getActualActionsRequestData(response)
  });
