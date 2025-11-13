import { PJN_FILE_DETAILS_PAGE } from '#constants/pjn/files.js';
import { getPJNFileNotesRequestData } from '#mappers/pjn/fileNotes.js';
import { postWithSession } from '#utils/request.js';

export const getFileNotesByPageRequest = ({ client, tableId, viewState }) =>
  postWithSession({
    client,
    url: PJN_FILE_DETAILS_PAGE,
    data: getPJNFileNotesRequestData({ viewState, tableId })
  });
