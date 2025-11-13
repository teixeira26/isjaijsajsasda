import { isArray, isObject, isValidDate } from '@Zerf-dev/utils';

export const isInstanceOf = (obj, instance) => obj instanceof instance;
export const isSomeInstance = (obj, instances) => instances.some(instance => isInstanceOf(obj, instance));
export const isShallowObject = obj => isObject(obj) && !isSomeInstance(obj, [Date, RegExp]);

export const changeField = (object, fieldName, newValue) => {
  // eslint-disable-next-line no-param-reassign
  object[fieldName] = newValue;
};

export const getComposedKeyValue = (obj, keys) => {
  return keys.map(key => obj[key]).join('_');
};

export const filterKeys = (obj, condition) =>
  Object.keys(obj)
    .filter(key => condition(key))
    .reduce((res, key) => ({ [key]: obj[key], ...res }), {});

// TODO: Remove when updating @Zerf-dev/utils
export const removeEmptyKeys = object => {
  const values = [undefined, null];
  if (isObject(object) && !Array.isArray(object) && !isValidDate(object)) {
    const newObject = {};
    Object.keys(object)
      .filter(key => !values.includes(object[key]))
      .forEach(key => {
        newObject[key] = removeEmptyKeys(object[key]);
      });
    return newObject;
  }
  return object;
};

// TODO: Remove when updating @Zerf-dev/utils
export const convertToDotNotation = (obj, newObj = {}, prefix = '') => {
  Object.keys(obj).forEach(key => {
    if (isObject(obj[key]) && !isArray(obj[key]) && !isValidDate(obj[key])) {
      convertToDotNotation(obj[key], newObj, `${prefix + key}.`);
    } else {
      newObj[prefix + key] = obj[key];
    }
  });
  return newObj;
};

export const getFieldIfPassCondition =
  condition =>
  (field, fieldName, valueTrasnformation = value => value) =>
    condition(field) ? { [fieldName]: valueTrasnformation(field) } : {};

export const getFieldIfExists = getFieldIfPassCondition(value => !!value);

export const getFieldIfIsNotAnEmptyArray = getFieldIfPassCondition(array => !!array.length);

export const getOrElse = (value, defaultValue) => value ?? defaultValue;

export const getValueOrEmptyString = value => getOrElse(value, '');

export const valueOrUndefined = value => value || undefined;

export const groupObjByKeys = (arr, keys) =>
  arr.reduce((acc, obj) => {
    const group = getComposedKeyValue(obj, keys);
    acc[group] = acc[group] || [];
    acc[group].push(obj);
    return acc;
  }, {});

export const valueIfNotUndefined = (value, defaultValue) => (value === undefined ? defaultValue : value);

export const mapObject = item => {
  const object = item?.toObject?.() || item;

  // eslint-disable-next-line no-underscore-dangle
  return object ? { id: object?._id, ...object } : object;
};
