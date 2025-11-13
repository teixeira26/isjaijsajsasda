/* eslint-disable id-length */
import { PJN_FILE_DETAILS_PAGE } from '#constants/pjn/files.js';
import {
  getPjnParticipantsPagesRequestData,
  getPjnParticipantsRequestData
} from '#mappers/pjn/participants.js';
import { TABLE_VIEW_STATE_REGEX } from '#regex/pjn/pjn.js';
import { PARTICIPANTS_ROWS_ID_SELECTOR } from '#selectors/pjn/participants.js';
import { getMatchedString } from '#utils/regex.js';
import { postWithSession } from '#utils/request.js';
import { getResponseElementsBySelector } from '#utils/scraping.js';

export const getFileParticipantsRequest = ({ client, response }) =>
  postWithSession({
    client,
    url: PJN_FILE_DETAILS_PAGE,
    data: getPjnParticipantsRequestData({ response })
  });

const getParticipantsPageRequestFields = (response, pageNumber) => {
  const viewState = getMatchedString(response.data, TABLE_VIEW_STATE_REGEX);
  const rowsIds = [...getResponseElementsBySelector(response, PARTICIPANTS_ROWS_ID_SELECTOR)].map(
    element => element?.attribs.id
  );
  const pageId = `expediente:j_idt299:j_idt261:${pageNumber}:j_idt263`;
  const rowsIdsFields = rowsIds.reduce(
    (acc, rowId) => ({
      ...acc,
      [`${rowId}:state`]: '1',
      [`${rowId}:options`]: ''
    }),
    {}
  );
  return { viewState, pageId, rowsIdsFields };
};

export const getFileParticipantsByPageRequest = ({ client, response, pageNumber }) => {
  const { viewState, pageId, rowsIdsFields } = getParticipantsPageRequestFields(response, pageNumber);
  return postWithSession({
    client,
    url: PJN_FILE_DETAILS_PAGE,
    data: getPjnParticipantsPagesRequestData({ viewState, response, pageId, rowsIdsFields })
  });
};
