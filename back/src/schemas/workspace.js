import { isString } from '@Zerf-dev/utils';

import errors from './errors.js';

import { stringMatchesRegex } from '#utils/regex.js';
import { EMAIL_REGEX } from '#constants/regex.js';

export default {
  workspaceName: {
    in: ['body'],
    isString: true,
    errorMessage: errors.WORKSPACE.NAME
  },
  workspacePicture: {
    in: ['body'],
    isString: true,
    errorMessage: errors.WORKSPACE.PICTURE,
    optional: true
  },
  workspaceInvitees: {
    in: ['body'],
    isArray: true,
    errorMessage: errors.WORKSPACE.INVITEES
  },
  'workspaceInvitees[*]': {
    in: ['body'],
    custom: {
      options: value =>
        isString(value?.email) &&
        stringMatchesRegex(value?.email, EMAIL_REGEX) &&
        isString(value?.role) &&
        isString(value?.inviteId) &&
        Object.keys(value).length === 3
    },
    errorMessage: errors.WORKSPACE.INVITEES_FORMAT,
    optional: true
  }
};
