import { v4 as uuidv4 } from 'uuid';

import { asyncLocalStorage } from '#utils/asyncLocalStorage.js';

const genReqId = (req, res) => {
  const id = req.headers['x-request-id'];
  if (id) {
    return id;
  }
  const uuid = uuidv4();
  res.header('x-request-id', uuid);
  return uuid;
};

// eslint-disable-next-line no-empty-function
export const executeWithAsyncStore = (requestId = uuidv4(), callback = () => {}) =>
  asyncLocalStorage.run(new Map(), async () => {
    asyncLocalStorage.getStore().set('requestId', requestId);
    await callback();
  });

export const createRequestId = (req, res, next) => {
  const requestId = genReqId(req, res);
  asyncLocalStorage.run(new Map(), () => {
    asyncLocalStorage.getStore().set('requestId', requestId);
    next();
  });
};
