import { noWorkspaceError } from '../errors.js';

import { catchRequest } from '#helpers/request.js';
import { isObjectId } from '#utils/mongoose.js';

export default (req, res, next) => {
  const { user } = req;
  if (!isObjectId(user.workspace)) {
    return catchRequest({ res, err: noWorkspaceError('1099') });
  }
  return next();
};
