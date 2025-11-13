/* eslint-disable id-length */
export const INTERVENING_PARTICIPANTS_SELECTOR =
  'tbody > tr[id^="expediente:participantsTable:"]:not([style="display: none;"])';
export const PARTICIPANTS_ROWS_ID_SELECTOR = 'tr[id^="expediente:participantsTable"][id$="j_idt290"]';
export const PARTICIPANTS_TABLE_PAGE_NUMBER_SELECTOR =
  'div[id="expediente:j_idt299:j_idt259"] > ul > li:last-child > a > span';

export const getExtraParticipantsSelector = participantType =>
  `tbody > tr[id^="expediente:${participantType}Table"]`;
