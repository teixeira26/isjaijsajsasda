/* eslint-disable id-length */
export const FILE_ID_REGEX = /,{\\'(.*)\\':\\/;
export const VINCULATED_FILE_NUMBER = /<div style="width: 140px;">(.*)/;
export const LEAVE_NOTE_RESPONSE_URL_REGEX =
  /<partial-response><redirect url="(.*)"><\/redirect><\/partial-response>/;
export const LEAVE_NOTE_RESPONSE_ERROR_MESSAGE_REGEX = /<span class="ui-messages-error-summary">(.*)<\/span>/;
export const LEAVE_NOTE_RESPONSE_MESSAGE_REGEX = /<span class="ui-messages-info-summary">(.*)<\/span>/;
