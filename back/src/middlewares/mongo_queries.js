import sanitize from 'mongo-sanitize';

import { invalidMongoIdError } from '../errors.js';

import { catchRequest } from '#helpers/request.js';

export default (req, res, next) => {
  sanitize(req.query);
  if (req.params.id && !req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
    return catchRequest({ err: invalidMongoIdError(req.params.id, '1038'), res });
  }
  return next();
};
