/* eslint-disable id-length */
import { PJN_FILE_DETAILS_PAGE } from '#constants/pjn/files.js';
import { getPjnVinculatedFilesPagesRequestData } from '#mappers/pjn/vinculatedFiles.js';
import { TABLE_VIEW_STATE_REGEX } from '#regex/pjn/pjn.js';
import { getMatchedString } from '#utils/regex.js';
import { postWithSession } from '#utils/request.js';

const getVinculatedFilesPageRequestFields = (response, pageNumber) => {
  const viewState = getMatchedString(response.data, TABLE_VIEW_STATE_REGEX);
  const pageId = `expediente:j_idt376:j_idt261:${pageNumber}:j_idt263`;
  return { viewState, pageId };
};

export const getFileVinculatedFilesByPageRequest = ({ client, response, pageNumber }) => {
  const { viewState, pageId } = getVinculatedFilesPageRequestFields(response, pageNumber);
  return postWithSession({
    client,
    url: PJN_FILE_DETAILS_PAGE,
    data: getPjnVinculatedFilesPagesRequestData({ viewState, response, pageId })
  });
};
