import { isArray, removeDuplicates } from '@Zerf-dev/utils';

import { FIELDS_TYPES_PER_MODEL, MONGO_KEYS, VALID_LOGICAL_OPERATORS } from '../constants.js';
import { mongoose } from '../db.js';

import { isShallowObject } from '#utils/object/index.js';
import { CUSTOM_TRANSFORMATIONS, MONGO_TRANSFORMATIONS } from '#constants/transformations.js';
import { createMatchAggregation, isObjectId } from '#utils/mongoose.js';
import { composePromises } from '#utils/promises.js';

export const getModelFields = model => Object.keys(model.schema.paths);

export const isValidId = id => id && id.match(/^[0-9a-fA-F]{24}$/);

const caseInsensitiveILike = string => new RegExp(`.*${string}.*`, 'i');

const buildQueryForAnyField = (value, collection) => {
  const { string: stringFields, number: numberFields } = FIELDS_TYPES_PER_MODEL[collection];
  const or = [];
  stringFields.forEach(field => {
    or.push({ [field]: caseInsensitiveILike(value) });
  });
  if (parseInt(value, 10)) {
    numberFields.forEach(field => {
      or.push({ [field]: parseInt(value, 10) });
    });
  }
  return or;
};

export const withTransaction = async transaction => {
  const session = await mongoose.startSession();
  await session
    .withTransaction(() => transaction(session))
    .catch(async err => {
      await session.endSession();
      return Promise.reject(err);
    });
  return session.endSession();
};

export const withTransactionAndResult = async transaction => {
  let result = {};
  const session = await mongoose.startSession();
  return composePromises([
    () => session.withTransaction(() => transaction(session).then(res => (result = res))),
    () => session.endSession(),
    () => result
  ])().catch(async err => {
    await session.endSession();
    return Promise.reject(err);
  });
};

const mergeDefault = (query, defaultVal) => (query ? { ...defaultVal, ...query } : defaultVal);

const parseCustomTransforms = obj =>
  Object.entries(obj).reduce((acum, [key, val]) => {
    const buffer = {};
    let value = val;
    if (isShallowObject(val) && !isObjectId(val)) {
      value = parseCustomTransforms(val);
    }
    const transformKey = Object.keys(CUSTOM_TRANSFORMATIONS).find(transfKey => key.includes(transfKey));
    if (transformKey) {
      buffer[key.replace(transformKey, '')] = CUSTOM_TRANSFORMATIONS[transformKey](value);
    } else {
      buffer[key] = value;
    }
    return { ...acum, ...buffer };
  }, {});

const ANY_KEY = 'any';

const parseMongoKeys = (obj, previousKey) =>
  Object.keys(obj).reduce((acum, oldKey) => {
    if (VALID_LOGICAL_OPERATORS.includes(oldKey)) {
      obj[oldKey] = Object.entries(obj[oldKey]).reduce((acc, [key, value]) => {
        acc[key] = parseMongoKeys(value, key);
        return acc;
      }, {});
    }
    const map = MONGO_TRANSFORMATIONS[oldKey] || MONGO_TRANSFORMATIONS[previousKey];
    let value = map?.(obj[oldKey]) || obj[oldKey];
    if (oldKey === ANY_KEY) {
      return { ...acum, [oldKey]: value };
    }
    if (isShallowObject(value) && !isObjectId(value) && !isArray(value)) {
      value = parseMongoKeys(value, oldKey);
    }
    const mongoKey = MONGO_KEYS[oldKey] || oldKey;
    return { ...acum, [mongoKey]: value };
  }, {});

export const parseFilters = (query, name, initialFilter) => {
  const filterQuery = mergeDefault(query?.[name]?.filter, initialFilter);
  const customQuery = parseCustomTransforms(filterQuery);
  const filter = parseMongoKeys(customQuery);

  if (filter.any) {
    const { any: value } = filter;
    const or = buildQueryForAnyField(value, name);
    delete filter.any;
    filter.$or = or;
  }

  return filter;
};

export const buildQuery = ({ Model, query, initialFilter, initialSort, initialLimit, offset = 0 }) => {
  const name = Model.collection.collectionName;
  if (!query[name]) {
    return Model.find(parseMongoKeys(initialFilter), null, {
      sort: initialSort,
      limit: initialLimit || undefined
    });
  }
  const filter = parseFilters(query, name, initialFilter);
  const sort = mergeDefault(query[name].sort, initialSort);
  const limit = query[name].limit ? parseInt(query[name].limit, 10) : initialLimit;
  return Model.find(filter, null, { sort }).limit(limit).skip(offset);
};

export const buildPaginatedQuery = ({ Model, query, initialFilter, initialSort, initialLimit, offset = 0 }) =>
  composePromises([
    () => Model.countDocuments(parseFilters(query, Model.collection.collectionName, initialFilter)),
    total =>
      buildQuery({ Model, query, initialFilter, initialSort, initialLimit, offset }).then(result => ({
        total,
        result,
        hasMore: total > offset + result.length
      }))
  ])();

export const buildPaginatedQueryWithOr = ({ Model, query, mongoFilter, initialSort, initialLimit, offset = 0 }) => {
  const name = Model.collection.collectionName;
  
  if (!query[name]) {
    return composePromises([
      () => Model.countDocuments(mongoFilter),
      total =>
        Model.find(mongoFilter, null, { sort: initialSort })
          .limit(initialLimit || undefined)
          .skip(offset)
          .then(result => ({
            total,
            result,
            hasMore: total > offset + result.length
          }))
    ])();
  }
  
  const parsedFilters = parseFilters(query, name, {});
  const finalFilter = { ...mongoFilter, ...parsedFilters };
  const sort = mergeDefault(query[name].sort, initialSort);
  const limit = query[name].limit ? parseInt(query[name].limit, 10) : initialLimit;
  
  return composePromises([
    () => Model.countDocuments(finalFilter),
    total =>
      Model.find(finalFilter, null, { sort })
        .limit(limit)
        .skip(offset)
        .then(result => ({
          total,
          result,
          hasMore: total > offset + result.length
        }))
  ])();
};

export const buildAggregation = ({
  Model,
  query,
  initialFilter,
  initialSort,
  initialLimit,
  extraAggregations = []
}) => {
  const name = Model.collection.collectionName;
  const filter = parseFilters(query, name, initialFilter);
  const sort = mergeDefault(query[name]?.sort, initialSort);
  const limit = query[name]?.limit ? parseInt(query[name].limit, 10) : initialLimit;
  const aggregation = Model.aggregate([
    createMatchAggregation(filter),
    ...extraAggregations,
    { $sort: sort }
  ]);
  return limit ? aggregation.limit(limit) : aggregation;
};
export const buildPopulatedQuery = (
  Model,
  query,
  initialFilter,
  initialSort,
  initialLimit,
  fieldName,
  populatedPath,
  parentId
  // eslint-disable-next-line max-params
) => {
  const filter = parseFilters(query, fieldName, initialFilter) || {};
  const sort = mergeDefault(query[fieldName]?.sort, initialSort);
  const limit = query[fieldName]?.limit ? parseInt(query[fieldName]?.limit, 10) : initialLimit;
  const params = query[fieldName]
    ? { match: filter, sort, limit }
    : { match: {}, sort: initialSort, limit: initialLimit };
  return Model.findById(parentId).populate({ path: populatedPath, ...params });
};

export const removeDuplicateIds = array => removeDuplicates(array.map(element => element.toString()));

// eslint-disable-next-line new-cap
export const toId = id => new mongoose.Types.ObjectId(id);

// eslint-disable-next-line no-unused-vars
export const removeId = ({ _id, ...rest }) => rest;
