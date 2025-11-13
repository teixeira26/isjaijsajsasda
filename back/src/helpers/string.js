import he from 'he';

import { UNICODE_REGEX } from '#constants/regex.js';

const replaceUnicode = (match, hex) => String.fromCharCode(parseInt(hex, 16));

/**
 * @param {string} str string to decode
 * @returns {string} decoded string
 */
export const decodeUnicode = str => str && str.replace(UNICODE_REGEX, replaceUnicode);

export const encodeLowerCase = str =>
  str && he.encode(str).replace(UNICODE_REGEX, (_, hex) => `&#x${hex.toLowerCase()};`);

export const decodeHtmlEntities = str => {
  const entities = {
    '&quot;': '"',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&apos;': "'"
  };
  return str.replace(/&[a-z]+;/g, entity => entities[entity] || entity);
};
