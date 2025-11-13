import { SORT_FUNCS, equals } from './constants.js';

/**
 * @module Array
 */

/**
 * Receives an array of strings, and returns an obj with that strings as properties with that string as value.
 * It throws an error if any of the values is not a valid string.
 * @function
 * @example
 * // returns { bootstrap: 'bootstrap', tech: 'tech', ops: 'ops' }
 * stringArrayToObject(['bootstrap', 'tech', 'ops']);
 * @param {string[]} namesArray Strings
 * @returns {Object[]} Object
 */
export const stringArrayToObject = namesArray => {
  if (namesArray.some(name => !name || typeof name !== 'string')) {
    throw new Error('Names must be strings and must not be empty');
  }
  const object = Object.fromEntries(namesArray.map(name => [name, name]));
  Object.freeze(object);
  return object;
};

/**
 * Receives a length, and returns a new Array with indexes on each position.
 * @function
 * @example
 * // returns [0, 1, 2, 3, 4]
 * arrayOfIndexes(5);
 * @param {number} length Length of the new array
 * @returns {number[]} Array of indexes
 */
export function arrayOfIndexes(length) {
  return Array(length)
    .fill(null)
    .map((_, index) => index);
}

/**
 * Concat two given arrays
 * @param {any[]} x Aray
 * @param {any[]} y Array
 * @returns {any[]} Array Array
 * @example
 * concat(['a'], ['b'])
 * // returns ['a', 'b']
 */
export const concat = (x, y) => x.concat(y);

/**
 * Given a value, returns a boolean that indicates if it's an array.
 * @function
 * @example
 * // returns false
 * isArray('Cuervo');
 * @example
 * // returns true
 * isArray([]);
 * @param {*} object Value to be checked
 * @returns {boolean} Is an array?
 */
export const isArray = object => object?.constructor?.name === 'Array';

/**
 * Check if the given array is empty.
 * @param {any[]} arr Array
 * @returns {bool} Is empty
 */
export const isEmpty = arr => !arr || !arr.length;

/**
 * Given an array, returns the last item of it.
 * @function
 * @example
 * // returns 4
 * lastItemArray([0, 1, 2, 3, 4])
 * @param {Array} array Array
 * @returns {*} Last Item
 */
export const lastItemArray = array => array[array.length - 1];

/**
 * Given an array and item, returns a boolean that indicates if the given index is the last in the array.
 * @param {Array} array Array
 * @param {any} item value
 * @param {function} comparator comparator inveked per elemet
 * @returns {bool} Is last item
 */
export const isLastItemArray = (array, item, comparator = equals) =>
  array.length - 1 === array.findIndex(i => comparator(i, item));

/**
 * It returns the updated array if the find result is success and if not, throws an error.
 * @function
 * @example
 * // returns [2, 3, 4, 8, 6, 7]
 * findAndUpdate(num => num === 5, num => num + 3, [2, 3, 4, 5, 6, 7]);
 * @param {function} condition Condition
 * @param {function} update Function to be applied
 * @param {Array} array Array
 * @returns {Array} Updated array
 */
export const findAndUpdate = (condition, update, array) => {
  const arrayCopy = [...array];
  const index = array.findIndex(condition);
  if (index === -1) {
    throw new Error('Index by condition not found');
  }
  arrayCopy[index] = update(arrayCopy[index]);
  return arrayCopy;
};

/**
 * Given an object, returns an array with the values of the object.
 * @function
 * @example
 * // returns [1, 2]
 * mapObjectValuesToArray({ one: 1, two: 2 });
 * @param {Object} obj Object
 * @returns {Array} Array with the values of the object
 */
export const mapObjectValuesToArray = obj => {
  const array = [];
  Object.keys(obj).forEach(key => {
    if (Object.hasOwnProperty.call(obj, key)) {
      array.push(obj[key]);
    }
  });

  return array;
};

/**
 * Given an array of numbers, returns the sum of the numbers.
 * @function
 * @example
 * // returns 10
 * sum([0, 1, 2, 3, 4]);
 * @param {number[]} array Array of numbers
 * @returns {number} Result
 */
export const sum = array => array.reduce((a, b) => a + b, 0);

/**
 * Given an array and a function, returns the sum of the numbers resulting of applying
 * the function to each of the positions of the Array.
 * @function
 * @example
 * // returns 16
 * sumBy(['bootstrap', 'proceso'], word => word.length);
 * @param {Array} array Array
 * @param {function} func Function
 * @returns {number} Result
 */
export const sumBy = (array, func) => sum(array.map(func));

const sort = (func, a, b) => (func(a, b) ? 1 : func(b, a) ? -1 : 0);

/**
 * Sorts an array 'ascendingly' or 'descendingly'.
 * @function
 * @example
 * import { ORDER_OPTIONS } from './constants.js';
 * // returns [-3, 0, 23]
 * sortArrayByOrder([-3, 23, 0], ORDER_OPTIONS.ASCENDINGLY);
 * @param {Array} array Array
 * @param {string} order Order => There's a constant named ORDER_OPTIONS with the orders options: 'ascendingly' or 'descendingly'
 * @param {string} key Optional Key for array of objects
 * @returns {Array} Sorted array
 */
export const sortArrayByOrder = (array, order, key) => {
  const sortFunc = SORT_FUNCS[order];
  return array.sort((a, b) => (key ? sort(sortFunc, a[key], b[key]) : sort(sortFunc, a, b)));
};

/**
 * Given an array, returns the array without duplicates.
 * @function
 * @example
 * // returns [1, 2, 3, 4, 5, 6, 7]
 * removeDuplicates([1, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7])
 * @param {Array} array Array
 * @returns {Array} Array without duplicates
 */
export const removeDuplicates = array => Array.from(new Set([...array]));

/**
 * Given an array and a condition, returns an array with two subarrays.
 * The first one is an array with all the elements that fulfill the condition and
 * the second one is an array with all the ones that didn't fulfill the condition.
 * @function
 * @example
 * // returns [[4, 5], [1, 2, 3]]
 * splitArray([1, 2, 3, 4, 5], biggerThanThree)
 * @param {Array} array Array to be splitted
 * @param {function} splitFunction Function
 * @returns {Array} splittedArrays
 */
export const splitArray = (array, splitFunction) => [
  array.filter(value => splitFunction(value)),
  array.filter(value => !splitFunction(value))
];

/**
 * Check if arr1 constains arr2
 * @param {any[]} arr1 Array
 * @param {any[]} arr2 Array
 * @returns {bool} Constains all
 *
 * @example
 * containsAll([1, 2, 3, 4], [2, 3])
 * // returns true
 */
export const containsAll = (arr1, arr2) => arr2.every(arr2Item => arr1.includes(arr2Item));

/**
 * Check if the given arrays have the same values.
 * @param {any[]} arr1 List of arrays
 * @returns {bool} Same members
 *
 * @example
 * sameMembers([[2, 1], [1, 2]])
 * // return true
 */

export const sameMembers = arrays => {
  if (!arrays || arrays?.length <= 1) {
    return false;
  }
  const [first, ...values] = arrays;
  return values.every(value => containsAll(first, value) && containsAll(value, first));
};

/**
 * Return an array with a lenght equal to the given number and their respective indexes.
 * @param {number} n Number
 * @returns {number[]} Array
 *
 * @example
 * getKeysArray(3)
 * // returns [0, 1, 2]
 */
export const getKeysArray = n => Array.from(Array(n).keys());

/**
 * Remove a given value from the array.
 * @param {any[]} array Array
 * @param {any} value Value
 * @returns {any[]} Filtered Array
 *
 * @example
 * arrayWithoutValue([1, 2, 3, 4, 3], 3)
 * // returns [1, 2, 4]
 */
export const arrayWithoutValue = (array, value) => array.filter(v => v !== value);

/**
 * Appends an element to the end of the array.
 * @param {any[]} array Array
 * @param {any} value Value
 * @returns {any[]} Array with new value
 *
 * @example
 * append([1, 2], 3)
 * // retuns [1, 2, 3]
 */
export const append = (array, value) => [...array, value];
