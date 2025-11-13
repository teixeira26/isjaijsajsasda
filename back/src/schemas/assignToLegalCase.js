import errors from './errors.js';

export default {
  legalCaseId: {
    in: ['body'],
    isString: true,
    errorMessage: errors.ASSIGNMENT.LEGAL_CASE_ID
  },
  assigneeId: {
    in: ['body'],
    isString: true,
    errorMessage: errors.ASSIGNMENT.ASSIGNEE_ID
  }
};
