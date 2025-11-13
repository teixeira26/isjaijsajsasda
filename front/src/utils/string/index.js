import { Buffer } from 'buffer';

export const alphabeticCompare = (aString, otherString) => aString.localeCompare(otherString) === 0;

export const toBase64 = str => Buffer.from(str).toString('base64');
export const fromBase64 = str => Buffer.from(str, 'base64').toString('ascii');

export const capitalizeFirstLetter = string =>
  string?.[0].toUpperCase().concat(string.slice(1).toLowerCase());

export const formatStringIfExists = (string, formatFn) => (string ? formatFn(string) : '');

export const capitalizeEachFirstLetter = string => {
  const words = string.split(' ');
  return words.map(capitalizeFirstLetter).join(' ');
};
