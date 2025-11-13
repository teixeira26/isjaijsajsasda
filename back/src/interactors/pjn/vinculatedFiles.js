import { arrayOfIndexes } from '@Zerf-dev/utils';

import { logger } from '../../logger.js';

import LegalCase from '#models/cases.js';
import { VINCULATED_FILE_NUMBER } from '#regex/pjn/files.js';
import { getFileParticipantsByPageRequest } from '#scrapers/pjn/participants.js';
import { getPjnVinculatedFilesRequest } from '#scrapers/pjn/pjn.js';
import { VINCULATED_FILES_TABLE_PAGE_NUMBER_SELECTOR } from '#selectors/pjn/files.js';
import { getMatchedString } from '#utils/regex.js';
import { getInnerHTML, getResponseElementBySelector, getResponseElementsByTagName } from '#utils/scraping.js';

export const getInvolvedFile = vinculatedFileRow => {
  const fileNumber = getMatchedString(getInnerHTML(vinculatedFileRow), VINCULATED_FILE_NUMBER);
  const [jurisdiction, number] = fileNumber.split(' ');
  return LegalCase.findOne({
    'caseType.typeFields.number': number,
    'caseType.typeFields.jurisdiction': jurisdiction
    // eslint-disable-next-line no-underscore-dangle
  }).then(aCase => aCase?._id || fileNumber);
};

export const getInvolvedFilesFromResponse = response => {
  const vinculatedFilesRows = getResponseElementsByTagName(response, 'tr');
  return Promise.all([...vinculatedFilesRows].slice(1).map(getInvolvedFile));
};

const getVinculatedFilesByPage = (response, client) => pageNumber =>
  getFileParticipantsByPageRequest({ client, response, pageNumber })
    .then(aResponse => getInvolvedFilesFromResponse(aResponse))
    .catch(err => {
      logger.error(err);
      return Promise.reject(err);
    });

const getVinculatedFilesOfOtherPages = async (response, client) => {
  const numberOfPagesElement = getInnerHTML(
    getResponseElementBySelector(response, VINCULATED_FILES_TABLE_PAGE_NUMBER_SELECTOR)
  );
  const numberOfPages = numberOfPagesElement ? Number.parseInt(numberOfPagesElement) : 1;
  const results = await Promise.all(
    arrayOfIndexes(numberOfPages).slice(1).map(getVinculatedFilesByPage(response, client))
  );
  return results.flat();
};

export const getAllVinculatedFiles = client => response =>
  getInvolvedFilesFromResponse(response).then(involvedFilesOfFirstPage =>
    getVinculatedFilesOfOtherPages(response, client).then(involvedFilesOfOtherPages => [
      ...involvedFilesOfFirstPage,
      ...involvedFilesOfOtherPages
    ])
  );

export const getVinculatedFiles = (response, client) =>
  getPjnVinculatedFilesRequest({ client, response }).then(vinculatedResponse => {
    if (!vinculatedResponse) {
      return []; // no hay vinculados, listo
    }
    return getAllVinculatedFiles(client)(vinculatedResponse);
  });
