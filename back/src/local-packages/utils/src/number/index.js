/**
 * @module Number
 */

/**
 * Given a value, returns a boolean that indicates if it's a number.
 * @function
 * @example
 * // returns false
 * isNumber('Cuervo');
 * @example
 * // returns true
 * isNumber(10);
 * @param {*} value Value to be checked
 * @returns {boolean} Is a number?
 */
export const isNumber = value => typeof value === 'number';

/**
 * Given a value, a minimum and a maximum, returns a boolean that indicates if
 * the value is between the minimum and the maximum.
 * @function
 * @example
 * // returns true
 * inRange(6, 5, 7);
 * @example
 * // returns false
 * inRange(1, 5, 7);
 * @param {number} value Value to be checked
 * @param {number} min Minimum
 * @param {number} max Maximum
 * @returns {boolean} Is in range?
 */
export const inRange = (value, min, max) => min <= value && max >= value;

/**
 * Given a number, formats it to be shown as a percentage.
 * @function
 * @example
 * // returns '50%'
 * formatPercentage(50);
 * @param {number} value Number
 * @returns {string} Percentage
 */
export const formatPercentage = value => `${Math.round(value, 2)}%`;

/**
 * Given a number, returns a boolean that indicates if it's even.
 * @function
 * @example
 * // returns true
 * isEven(2);
 * @example
 * // returns false
 * isEven(3);
 * @param {number} value Number
 * @returns {boolean} Is even?
 */
export const isEven = value => value % 2 === 0;

/**
 * Given a number, returns a boolean that indicates if it's odd.
 * @function
 * @example
 * // returns false
 * isOdd(2);
 * @example
 * // returns true
 * isOdd(3);
 * @param {number} value Number
 * @returns {boolean} Is odd?
 */
export const isOdd = value => !isEven(value);

/**
 * Given a number, returns a boolean that indicates if it's an Integer.
 * @function
 * @example
 * // returns true
 * isInteger(2);
 * @example
 * // returns false
 * isInteger(3.14);
 * @param {number} value Number
 * @returns {boolean} Is an integer?
 */
export const isInteger = value => Number.isInteger(value);

/**
 * Given a number, returns a boolean that indicates if it's a Float.
 * @function
 * @example
 * // returns false
 * isFloat(2);
 * @example
 * // returns true
 * isFloat(3.14);
 * @param {number} value Number
 * @returns {boolean} Is a float?
 */
export const isFloat = value => isNumber(value) && !!(value % 1);

/**
 * Given a minimun and a maximum, returns a random number that's between them.
 * @function
 * @example
 * // returns a random number, for example 5
 * random(1, 10);
 * @param {number} min Minimum
 * @param {number} max Maximum
 * @returns {number} Random number
 */
export const random = (min, max) => Math.floor(Math.random() * (max - min)) + min;

/**
 * Represents as string a decimal number in another base.
 * radix: Which base to use for representing a numeric value. Must be an integer between 2 and 36.
 *  2 - The number will show as a binary value
 *  8 - The number will show as an octal value
 *  16 - The number will show as an hexadecimal value
 * @function
 * @example
 * // returns '1010'
 * convertDecimal(10, 2);
 * @example
 * // returns '12'
 * convertDecimal(10, 8);
 * @example
 * // returns 'a'
 * convertDecimal(10, 16);
 * @param {number} value Decimal to be converted
 * @param {number} radix Base
 * @returns {string} Number converted to base
 */
export const convertDecimal = (value, radix) => Number(value).toString(radix);

/**
 * Formats the passed value to the locale and currency specified.
 * locale is the IETF language tag. More info: http://www.lingoes.net/en/translator/langcode.htm
 * currency is the one used in the country specified in locale.
 * @function
 * @example
 * // returns '$1,234.56'
 * formatCurrency(1234.56, 'en-US', 'USD');
 * @param {number} value Value to be formatted
 * @param {string} locale Locale
 * @param {string} currency Targeted currency
 * @returns {string} Currency
 */
export const formatCurrency = (value, locale, currency) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
