import { isArray } from '../array/index.js';
import { camelToSnakeCase, isString, snakeToCamelCase } from '../string/index.js';

/**
 * @module Object
 */

/**
 * Given a value, returns a boolean that indicates if it's an object.
 * @function
 * @example
 * // returns false
 * isObject('Cuervo');
 * @example
 * // returns true
 * isNumber({});
 * @param {*} value Value to be checked
 * @returns {boolean} Is an object?
 */
export const isObject = value => typeof value === 'object';

const changeCaseObject = ({ originalObject, caseFunction, nestedCaseFunction }) => {
  const newObject = {};
  Object.entries(originalObject).forEach(([key, value]) => {
    newObject[caseFunction(key)] =
      isObject(value) && Object.keys(value).length ? nestedCaseFunction(value.dataValues) : value;
  });
  return newObject;
};

/**
 * Converts an object that has snake case keys to an object with camel case keys.
 * @function
 * @example
 * // returns { stringPrueba: 'string_prueba', sebastianTorrico: 'sebastian_torrico', edgardoBauza: 'edgardo_bauza' }
 * objectToCamelCase({ string_prueba: 'string_prueba', sebastian_torrico: 'sebastian_torrico', edgardo_bauza: 'edgardo_bauza' });
 * @param {Object} snakeCaseObject Snake case object
 * @returns {Object} Camel case object
 */
export const objectToCamelCase = snakeCaseObject =>
  changeCaseObject({
    originalObject: snakeCaseObject,
    caseFunction: snakeToCamelCase,
    nestedCaseFunction: objectToCamelCase
  });

/**
 * Converts an object that has camel case keys to an object with snake case keys.
 * @function
 * @example
 * // returns { string_prueba: 'stringPrueba', sebastian_torrico: 'sebastianTorrico', edgardo_bauza: 'edgardoBauza'  }
 * objectToSnakeCase({ stringPrueba: 'stringPrueba', sebastianTorrico: 'sebastianTorrico', edgardoBauza: 'edgardoBauza' });
 * @param {Object} camelCaseObject Camel case object
 * @returns {Object} Snake case object
 */
export const objectToSnakeCase = camelCaseObject =>
  changeCaseObject({
    originalObject: camelCaseObject,
    caseFunction: camelToSnakeCase,
    nestedCaseFunction: objectToSnakeCase
  });

/**
 * Returns a boolean that indicates if an object is empty or not.
 * @function
 * @example
 * // returns true
 * isEmptyObject({});
 * // returns false
 * isEmptyObject({ sanLorenzo: "de Almagro" });
 * @param {Object} object Object
 * @returns {boolean} Is an empty object?
 */
export const isEmptyObject = object => !Object.keys(object).length;

/**
 * Given an array of objects and a primary key, it generates a PK object.
 * @function
 * @example
 * // returns { a: { id: 'a', value: 'edgardoBauza' }, b: { id: 'b', value: 'sebastianTorrico'} }
 * generatePKObject([{ id: 'a', value: 'edgardoBauza' }, { id: 'b', value: 'sebastianTorrico' }], 'id');
 * @param {Array} list Array
 * @param {string} primaryKey Target key
 * @returns {Object} Object
 */
export const generatePKObject = (list, primaryKey) => {
  const object = {};
  list.forEach(elem => {
    object[elem[primaryKey]] = elem;
  });
  return object;
};

/**
 * Given an object and a value, returns the key to which that value belongs.
 * @function
 * @example
 * // returns 'c'
 * findKeyByValue({ a: 'stringPrueba', b: 'sebastianTorrico', c: 'edgardoBauza' }, 'edgardoBauza');
 * @param {Object} object Object
 * @param {*} value Value to be found
 * @returns {string} Key
 */
export const findKeyByValue = (object, value) => Object.keys(object).find(key => object[key] === value);

/**
 * Given an object, returns a new object without the keys that have undefined values.
 * @function
 * @example
 * // returns { a: null, b: 'sebastianTorrico', d: 0 }
 * deleteUndefined({ a: null, b: 'sebastianTorrico', c: undefined, d: 0, e: undefined });
 * @param {Object} object Object
 * @returns {Object} Object without undefined values
 */
export const deleteUndefined = object => {
  const newObject = { ...object };
  Object.keys(newObject).forEach(key => newObject[key] === undefined && delete newObject[key]);
  return newObject;
};

/**
 * Given an object, removes all keys with undefined or null values.
 * @function
 * @example
 * // returns { b: 'sebastianTorrico', d: 0 }
 * removeEmptyKeys({ a: null, b: 'sebastianTorrico', c: undefined, d: 0, e: undefined });
 * @param {Object} object Object
 * @returns {Object} Object without empty keys
 */
export const removeEmptyKeys = object => {
  const values = [undefined, null];
  if (isObject(object) && !Array.isArray(object)) {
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

const reduceObject = (element, reducer) => {
  if (!isObject(element) || !element) {
    return element;
  }
  const elementCopy = { ...element };
  return Object.keys(element).reduce((acum, key) => reducer(acum, key, elementCopy), {});
};

/**
 * Given an object of string values, it applies trim to all of them.
 * @function
 * @example
 * // returns { a: 'stringPrueba', b: 'sebastianTorrico', c: 'edgardoBauza' }
 * objectTrim({ a: '    stringPrueba    ', b: '    sebastianTorrico', c: 'edgardoBauza        ' });
 * @param {Object} values Object of string values
 * @returns {Object} Object with trimmed values
 */
export const objectTrim = values =>
  reduceObject(values, (accumulator, key) => {
    accumulator[key] = isString(values[key]) ? values[key].trim() : objectTrim(values[key]);
    return accumulator;
  });

/**
 * Given an object, returns a new object without null values.
 * @function
 * @example
 * // returns { b: 'sebastianTorrico', c: undefined, d: 0, e: undefined }
 * deleteNull({ a: null, b: 'sebastianTorrico', c: undefined, d: 0, e: undefined });
 * @param {Object} values Object
 * @returns {Object} Object without null values
 */
export const deleteNull = values =>
  reduceObject(values, (accumulator, key) => {
    if (values[key] !== null) {
      accumulator[key] = deleteNull(values[key]);
    }
    return accumulator;
  });

/**
 * Given an object and a value, it assigns that value to all the keys of the Object.
 * @function
 * @example
 * // returns { a: 'San Lorenzo', b: 'San Lorenzo', c: 'San Lorenzo' }
 * assignValueToAllKeys({ a: 'a', b: 'b', c: 'c' }, 'San Lorenzo')
 * @param {Object} object Object
 * @param {*} value Value
 * @returns {Object} Object with the value applied to all keys
 */
export const assignValueToAllKeys = (object, value) =>
  reduceObject(object, (accumulator, key) => ({ ...accumulator, [key]: value }));

/**
 * Returns the union of multiple objects but if the properties of the last objects
 * are repeated in the first ones then they will be overwritten.
 * @function
 * @example
 * // returns { a: 1, b: 3, c: 5, d:6 }
 * merge([{ a: 1, b: 2 }, { b: 3, c: 4 }, { c: 5, d: 6 }]);
 * @param {Array} objects Objects to be merged
 * @returns {Object} Object
 */
export const merge = objects => {
  const newObject = {};
  objects.map(object => Object.assign(newObject, object));
  return newObject;
};

/**
 * Given an object, returns a object with dot notation.
 * @function
 * @example
 * // returns { 'a.b': 'c' }
 * convertToDotNotation({ a: { b: 'c' } });
 * @param {Object} obj Original object
 * @param {Object} newObj New object
 * @param {string} prefix Prefix
 * @returns {Object} Object with dot notation
 */
export const convertToDotNotation = (obj, newObj = {}, prefix = '') => {
  Object.keys(obj).forEach(key => {
    if (isObject(obj[key]) && !isArray(obj[key])) {
      convertToDotNotation(obj[key], newObj, `${prefix + key}.`);
    } else {
      newObj[prefix + key] = obj[key];
    }
  });
  return newObj;
};

/**
 * Gets a value from an array of keys within an object.
 * @function
 * @example
 * // returns 'c'
 * getComposedKeyValue({ a: { b: 'c' } }, ['a', 'b']);
 * @param {Object} object Object
 * @param {Array} keys Keys
 * @returns {string} Composed Key
 */
export const getComposedKeyValue = (object, keys) =>
  keys.reduce((obj, key) => (obj && obj[key] !== 'undefined' ? obj[key] : undefined), object);

/**
 * Given an object and a list of keys, returns a new object without any of the given keys.
 * @param {Object} obj Object
 * @param {string[]} keys Keys to be omitted
 * @returns  {Object} Object
 *
 * @example
 * omitKeys({ a: 1, b: 2}, ['a'])
 * // returns { b: 2 }
 */
export const omitKeys = (obj, keys = []) => {
  if (!obj) {
    return {};
  }
  return keys.reduce(
    (acc, key) => {
      delete acc[key];
      return acc;
    },
    { ...obj }
  );
};
