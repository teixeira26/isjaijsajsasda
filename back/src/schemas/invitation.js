import errors from './errors.js';

export default {
  inviteIds: {
    in: ['body'],
    isArray: true,
    errorMessage: errors.WORKSPACE.INVITEES
  }
};
