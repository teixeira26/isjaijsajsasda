import errors from './errors.js';

export default {
  credentialId: {
    in: ['body'],
    isString: true,
    errorMessage: errors.CREDENTIALS.CREDENTIAL_ID
  }
};
