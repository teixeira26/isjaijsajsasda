import { arrayOfIndexes } from '@Zerf-dev/utils';
import { asyncify, parallelLimit, reflectAll } from 'async';

import { logger } from '#logger';

import { composeMethods } from '#utils/functions.js';

export const composePromises = composeMethods('then');

export const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const mapPromisesToResultsArray =
  (promises, limit, aDelay, numberOfRepetitions) => index => previousResults =>
    Promise.all(
      promises.slice(index * limit, Math.min(promises.length, (index + 1) * limit)).map(promise => promise())
    ).then(newResults => {
      const results = previousResults ? [...previousResults, ...newResults] : newResults;
      return aDelay && index !== numberOfRepetitions - 1 ? delay(aDelay).then(() => results) : results;
    });

const mapPromisesWithDelay = (promises, limit, aDelay, numberOfRepetitions) => index => () =>
  Promise.all(
    promises.slice(index * limit, Math.min(promises.length, (index + 1) * limit)).map(promise => promise())
  ).then(() => (aDelay && index !== numberOfRepetitions - 1 ? delay(aDelay) : Promise.resolve()));

const chunkPromises = mapPromisesFunction => (promises, limit, aDelay) => {
  const numberOfRepetitions = Math.ceil(promises.length / limit);
  return composePromises(
    arrayOfIndexes(numberOfRepetitions).map(mapPromisesFunction(promises, limit, aDelay, numberOfRepetitions))
  )();
};

export const chunkPromisesWithDelay = chunkPromises(mapPromisesToResultsArray);

// eslint-disable-next-line id-length
export const chunkPromisesWithDelayWithoutResults = chunkPromises(mapPromisesWithDelay);

export const asyncFilter = async (arr, callback) => {
  const fail = Symbol('');
  const results = await Promise.all(arr.map(item => callback(item).then(result => (result ? item : fail))));
  return results.filter(i => i !== fail);
};

export const asyncFindIndex = async (arr, asyncCallback) => {
  const promises = arr.map(asyncCallback);
  const results = await Promise.all(promises);
  const index = results.findIndex(result => result);
  return index;
};

export const retryPromiseNTimes = (promise, retries) =>
  promise().catch(
    err =>
      logger.error(err) ||
      logger.error(`retries left: ${retries}`) ||
      (retries > 0 ? retryPromiseNTimes(promise, retries - 1) : Promise.reject(err))
  );

export const parallelTasksWithLimit = (tasks, limit) => parallelLimit(tasks.map(asyncify), limit);

export const parallelSettledTasksWithLimit = (tasks, limit) =>
  parallelLimit(reflectAll(tasks.map(asyncify)), limit);
