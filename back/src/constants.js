import { SECONDS } from '#constants/time.js';

const USERS = 'users';

export const FIELDS_TYPES_PER_MODEL = {
  [USERS]: {
    string: ['name', 'surname', 'email', 'role.type']
  }
};

export const MONGO_KEYS = {
  gte: '$gte',
  lte: '$lte',
  lt: '$lt',
  gt: '$gt',
  or: '$or',
  and: '$and',
  in: '$in',
  'not-in': '$nin',
  regex: '$regex'
};

export const VALID_LOGICAL_OPERATORS = ['and', 'or'];

export const DEFAULT_UPLOAD_EXPIRE_TIME = 300;

export const DEFAULT_GET_EXPIRE_TIME = 60 * 60 * SECONDS;

export const VALID_FILE_EXTENSIONS = ['jpg', 'png', 'pdf'];
