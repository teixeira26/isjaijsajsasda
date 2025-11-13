import { repeat } from '@Zerf-dev/utils';

export const alphabeticCompare = (aString, otherString) => aString.localeCompare(otherString) === 0;

export const toBase64 = str => Buffer.from(str).toString('base64');
export const fromBase64 = str => Buffer.from(str, 'base64').toString('ascii');

export const capitalizeFirstLetter = string =>
  string?.[0].toUpperCase().concat(string.slice(1).toLowerCase());

export const replaceAll = (str, search, replacement) => str?.split(search)?.join(replacement);

export const startsWith = (str, search) => str?.startsWith(search);

export const isPositiveNumber = str => parseInt(str) > 0;

export const getNumberWithLength = (number, length) => {
  const numberString = `${parseInt(number)}`;
  return `${repeat(Math.max(numberString.length, length) - numberString.length)('0')}${numberString}`;
};
