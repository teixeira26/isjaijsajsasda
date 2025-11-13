import { EMAIL_REGEX } from './constants';

/**
 * @module Validations
 */

/**
 * Validates if a given string is a email.
 * @function
 * @example
 * // returns true
 * isValidEmail('sanlorenzo@zerf.com.ar');
 * @param {string} string Value to be validated
 * @returns {boolean} Is Valid Email?
 */
export const isValidEmail = string => EMAIL_REGEX.test(string);
