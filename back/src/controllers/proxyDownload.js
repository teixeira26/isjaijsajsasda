import { catchRequest, streamRequest } from '#helpers/request.js';
import '#scrapers/pjn/pjn.js';
import { requestStartsByGettingFavoritePjnFilePage } from '#interactors/pjn/favoriteFiles.js';
import { requestStartsByGettingPjnFilePage } from '#interactors/pjn/files.js';
import LegalCase from '#models/cases.js';
import { getWithSession } from '#utils/request.js';
import { getAllCookies } from '#utils/scraping.js';

const getProxyParams = async req => {
  const url = req.params[0];
  const associatedFile = req.params.id;
  const legalCase = await LegalCase.findById(associatedFile);
  const credential = legalCase?.credentials[0];

  return { url, legalCase, credential };
};

const getRequestForFileFunction = credential =>
  credential.isPublic || credential.isMarkedAsFavorite
    ? requestStartsByGettingFavoritePjnFilePage
    : requestStartsByGettingPjnFilePage;

export const proxyDownload = async (req, res) => {
  const { url, legalCase, credential } = await getProxyParams(req);
  const requestForFile = getRequestForFileFunction(credential);

  const downloadResponse = await requestForFile((client, response) => [
    () => {
      const cookies = getAllCookies(response);
      return getWithSession({ url, client, cookies, responseType: 'stream' });
    }
  ])(legalCase, {}, credential).catch(err =>
    catchRequest({ err, res, message: 'Error downloading file', internalCode: '4000' })
  );

  return streamRequest({
    response: downloadResponse.data,
    headers: downloadResponse.headers,
    code: 200,
    res
  });
};
