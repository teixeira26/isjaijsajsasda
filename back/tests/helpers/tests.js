import dotenv from 'dotenv';

import { mongoose, initDatabase } from '../../src/db.js';
import { SECRETS_FILE_PER_ENV, SECRETS_ENVS } from '../../src/constants/secrets.js';

import { MODELS } from './constants.js';
import { deleteDocumentsFrom } from './db.js';

export const compareFields = (anObject, otherObject) => {
  Object.keys(otherObject).forEach(field => {
    const expected = mongoose.Types.ObjectId.isValid(anObject[field])
      ? anObject[field].toString()
      : anObject[field];
    expect(expected?.toObject?.() || expected).toEqual(otherObject[field]);
  });
};

export const compareArrays = (anArray, otherArray, transformation = array => array) => {
  expect(transformation(anArray).sort()).toEqual(transformation(otherArray).sort());
};

export const prepareTests = (dbName, beforeEveryTest, afterEachTest, afterEveryTest) => {
  beforeAll(async () => {
    dotenv.config({ path: SECRETS_FILE_PER_ENV[SECRETS_ENVS.TESTING] });
    await initDatabase(dbName);
    await deleteDocumentsFrom(MODELS);
    await beforeEveryTest?.();
  });
  afterEach(async () => {
    await deleteDocumentsFrom(MODELS);
    await afterEachTest?.();
  });
  afterAll(async () => {
    await mongoose.connection.close();
    await afterEveryTest?.();
  });
};
