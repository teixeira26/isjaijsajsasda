import { CHILEAN_PHONE } from './constants';
import { NON_DIGIT_REGEX } from './regex';

/**
 * @module Phone
 */

/**
 * Given a phone number, returns it with only the digit characters.
 * @function
 * @example
 * // returns '12029182132'
 * getCleanedPhoneNumber('+1 202-918-2132');
 * @param {string} str Phone number
 * @returns {string} Phone number with only digits
 */
export const getCleanedPhoneNumber = str => `${str}`.replace(NON_DIGIT_REGEX, '');

/**
 * Formats a phone number, according to a given phone type. By default the format is Chilean type.
 * @function
 * @example
 * // returns '+56 9 4545 4545'
 * formatPhoneNumber('+56945454545');
 * @param {string} str Phone number
 * @param {string} phoneType Phone type
 * @returns {string} Phone number or empty string
 */
export const formatPhoneNumber = (str, phoneType = CHILEAN_PHONE) => {
  const cleaned = getCleanedPhoneNumber(str);
  const match = cleaned.match(phoneType.regex);
  return match ? phoneType.format(match) : '';
};
