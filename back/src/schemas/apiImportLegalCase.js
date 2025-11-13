import errors from './errors.js';

export default {
  legalCaseId: {
    in: ['body'],
    isString: true,
    errorMessage: errors.API_IMPORT.LEGAL_CASE_ID
  },
  workspace: {
    in: ['body'],
    isString: true,
    errorMessage: errors.API_IMPORT.WORKSPACE
  }
};
