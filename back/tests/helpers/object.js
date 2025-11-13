import { isArray, isValidDate } from '@Zerf-dev/utils';

import { mongoose } from '../../src/db.js';
import { isInstanceOf, isShallowObject } from '../../src/utils/object/index.js';
import { isObjectId } from '../../src/utils/mongoose.js';

const convertItemToString = item => {
  if (isShallowObject(item) && !isArray(item) && !isObjectId(item)) {
    // eslint-disable-next-line no-use-before-define
    return convertDatesToString(item);
  }
  if (isInstanceOf(item, mongoose.Types.ObjectId)) {
    return item.toString();
  }
  if (isValidDate(item)) {
    return item.toISOString();
  }
  return item;
};

export const convertDatesToString = obj => {
  const newObj = {};
  Object.keys(obj).forEach(key => {
    if (isShallowObject(obj[key]) && !isArray(obj[key]) && !isObjectId(obj[key])) {
      newObj[key] = convertDatesToString(obj[key]);
    } else if (isArray(obj[key])) {
      newObj[key] = obj[key].map(item => convertItemToString(item));
    } else if (isObjectId(obj[key])) {
      newObj[key] = obj[key].toString();
    } else if (isValidDate(obj[key])) {
      newObj[key] = obj[key].toISOString();
    } else {
      newObj[key] = obj[key];
    }
  });
  return newObj;
};
