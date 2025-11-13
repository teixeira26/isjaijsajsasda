import { inspect } from 'util';

import mongooseLib from 'mongoose';

import { logger } from '#logger';

import { isDevelopmentEnv } from '#utils/envs.js';

export const mongoose = mongooseLib;

const prettyMsgMapper = m =>
  inspect(m, false, 10, true)
    .replace(/\n/g, '')
    .replace(/\s{2,}/g, ' ');

const { msgTitle, msgMapper } = process.env.PRETTY_PINO
  ? {
      msgMapper: prettyMsgMapper,
      msgTitle: '\x1B[0;36mMongoose\x1B[0m'
    }
  : {
      msgMapper: JSON.stringify,
      msgTitle: 'Mongoose'
    };

if (isDevelopmentEnv()) {
  mongoose.set('debug', (collectionName, methodName, ...methodArgs) => {
    const msg = `${msgTitle}: ${collectionName}.${methodName}(${methodArgs
      .map(({ session, ...arg }) => msgMapper({ ...arg, ...(session ? { inSession: true } : {}) }))
      .join(', ')})`;

    return logger.info({
      msg,
      collectionName,
      methodName,
      methodArgs
    });
  });
}

export const getMongoConnectionString = dbName => {
  const { DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME, DB_PREFIX, DB_NAME_TEST, DB_REPLICA_SET } =
    process.env;
  const DB_PER_ENV = {
    development: {
      user: DB_USER,
      password: DB_PASSWORD,
      port: DB_PORT,
      prefix: DB_PREFIX,
      name: DB_NAME,
      host: DB_HOST,
      replicaSet: DB_REPLICA_SET
    },
    production: {
      user: DB_USER,
      password: DB_PASSWORD,
      port: DB_PORT,
      prefix: DB_PREFIX,
      name: DB_NAME,
      host: DB_HOST,
      replicaSet: DB_REPLICA_SET
    },
    testing: {
      user: DB_USER,
      password: DB_PASSWORD,
      port: DB_PORT,
      prefix: DB_PREFIX,
      name: DB_NAME_TEST,
      host: DB_HOST,
      replicaSet: DB_REPLICA_SET
    }
  };
  const { user, password, host, port, prefix, name, replicaSet } = DB_PER_ENV[process.env.NODE_ENV];
  return `${prefix}://${user ? `${user}:${password}@` : ''}${host}${port ? `:${port}` : ''}/${
    dbName || name
  }${replicaSet ? `?replicaSet=${replicaSet}` : ''}`;
};

export const initDatabase = async dbName => {
  await mongoose.connect(getMongoConnectionString(dbName), { authSource: 'admin' });
  return mongoose;
};

export const schema = mongoose.Schema;
