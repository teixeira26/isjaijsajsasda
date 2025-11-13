import { isEmptyObject } from '@Zerf-dev/utils';

import { MONGO_KEYS } from '#constants/query';
import { endOfDay, endOfDayUTC, startOfDayUTC } from '#utils/date';

import { FILTER_TYPES } from './constants';

export const getDefaultValue = (options = []) =>
  options.reduce(
    (acc, { field, type }) => ({
      ...acc,
      [field]: {
        type,
        values: []
      }
    }),
    {}
  );

export const optionsMapper = options =>
  Object.entries(options).reduce(
    (acc, [field, { values }]) =>
      acc.concat(Object.entries(values).map(([id, { label }]) => ({ field, id, label }))),
    []
  );

export const filterMapperByType = {
  [FILTER_TYPES.CHECKBOX_ACTIVATED]: (field, value) => ({
    [field]: value
  }),
  [FILTER_TYPES.CHECKBOX]: (field, values) => ({
    [MONGO_KEYS.OR]: values.map(({ dbKey, value }) => ({ [field]: { [dbKey]: value } }))
  }),
  [FILTER_TYPES.DATE_RANGE]: (field, values) => ({
    [field]: {
      [MONGO_KEYS.GTE]: startOfDayUTC(values[0].value.from),
      [MONGO_KEYS.LTE]: endOfDayUTC(values[0].value.to)
    }
  }),
  [FILTER_TYPES.DATE_RANGE_AGGREGATION]: (field, values) => ({
    [field]: {
      [`${MONGO_KEYS.GTE}.date`]: values[0].value.from,
      [`${MONGO_KEYS.LTE}.date`]: endOfDay(values[0].value.to)
    }
  }),
  [FILTER_TYPES.INTERSECT_CHECKBOX]: (field, values) => ({
    [MONGO_KEYS.AND]: values.map(({ dbKey, value }) => ({ [field]: { [dbKey]: value } }))
  })
};

export const buildFilterQuery = selectedFilters =>
  Object.entries(selectedFilters).map(([field, { type, values }]) =>
    isEmptyObject(values) ? {} : filterMapperByType[type](field, Object.values(values))
  );

export const isNotDateFilter = ({ type }) =>
  type !== FILTER_TYPES.DATE_RANGE && type !== FILTER_TYPES.DATE_RANGE_AGGREGATION;
