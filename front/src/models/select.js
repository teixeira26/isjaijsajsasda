import i18next from 'i18next';

import { TYPE } from '#components/Select/constants';

export const findOptionByValue = (options, value) => options.find(option => option?.value === value);

export const getOptions = (resource, optionsID) =>
  Object.values(optionsID).map(value => ({
    label: i18next.t(`${resource}:${value}`),
    value
  }));

export const getDefaultOption = (options = [], value) =>
  options?.[options.findIndex(option => option?.value === value)];

export const getOptionsFromArray = (resource, optionsID, useTranslationAsValue = true) =>
  optionsID.map(value => {
    const translation = i18next.t(`${resource}:${value}`);
    return {
      label: translation,
      value: useTranslationAsValue ? translation : value
    };
  });

export const isSingleOption = type => type === TYPE.SINGLE_OPTION;
export const isDateSelect = type => type === TYPE.DATE;
