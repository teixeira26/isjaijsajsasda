import i18next from 'i18next';

import { mapToOptions } from '../Select/utils';

import { LOCATION_TYPE } from './constants';
import countryEmojis from './countriesEmojis.json';
import countryNamesByLocale from './countriesNames.json';
import ProvincesNames from './provincesNames.json';

export const countryNames = countryNamesByLocale?.find(
  ({ locale }) => locale === i18next.language
)?.countries;

export const getCountryProvincesNames = countryCode =>
  ProvincesNames?.filter(({ country }) => country === countryCode);

export const createCountryLabel = code => {
  const value = code?.value || code;
  return code ? `${countryEmojis[value]} ${countryNames[value]}` : '';
};

export const createCountryOptions = () => mapToOptions(countryNames, createCountryLabel, code => code);

export const createProvincesOptions = countryCode =>
  Object.entries(getCountryProvincesNames(countryCode)).map(([, { name }]) => ({
    label: name,
    value: name
  }));

export const createLocationOptions = {
  [LOCATION_TYPE.COUNTRY]: createCountryOptions,
  [LOCATION_TYPE.PROVINCE]: createProvincesOptions
};
