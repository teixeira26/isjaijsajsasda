import { JURISDICTION_VALUES } from '../constants/pjn/files.js';

export default {
  USER: {
    NAME: { internal_code: '0032', message: 'name must be present and should be a string' },
    SURNAME: { internal_code: '0033', message: 'surname must be present and should be a string' },
    EMAIL: { internal_code: '0034', message: 'email must be present and should be valid' },
    PASSWORD: { internal_code: '0035', message: 'password must be present and should be a string' },
    PASSWORD_LENGTH: { internal_code: '0037', message: 'password should be at least 8 characters length' },
    PASSWORD_TYPE: {
      internal_code: '0038',
      message: 'password should have at least one upper case letter and a number'
    }
  },
  CREDENTIALS: {
    USERNAME: { internal_code: '0039', message: 'username must be present and should be a string' },
    PASSWORD: { internal_code: '0040', message: 'password must be present and should be a string' },
    SYSTEM_TYPE: { internal_code: '0041', message: 'systemType must be present and should be a string' },
    ID: { internal_code: '0045', message: 'credentialId must be present and should be a string' }
  },
  PUBLIC_SEARCH: {
    NUMBER: { internal_code: '0042', message: 'number must be present and should be number greater than 0' },
    YEAR: { internal_code: '0043', message: 'year must be present and should be 4 characters long' },
    JURISDICTION: {
      internal_code: '0044',
      message: `jurisdiction must be present and should be a value between 0 and ${
        Object.values(JURISDICTION_VALUES).length
      }`
    }
  },
  SUBSCRIPTIONS: {
    TOKEN: { internal_code: '0046', message: 'token must be present and should be a string' },
    PAYER_EMAIL: { internal_code: '0047', message: 'payer.email must be present and should be a string' },
    PLAN_TYPE: { internal_code: '0048', message: 'planType must be present and should be a string' },
    PERIOD: { internal_code: '0054', message: 'period must be present and should be a string' }
  },
  CANCEL_REASON: {
    TYPE: { internal_code: '0049', message: 'type must be present and should be a string' }
  },
  WORKSPACE: {
    NAME: { internal_code: '0050', message: 'workspace name must be present and should be a string' },
    PICTURE: { internal_code: '0051', message: 'workspace picture must be a string' },
    INVITEES: { internal_code: '0052', message: 'workspace invitees must be an array' },
    INVITEES_FORMAT: {
      internal_code: '0053',
      message: 'workspace invitees must be an array of objects with email, role and inviteId'
    }
  },
  ASSIGNMENT: {
    LEGAL_CASE_ID: { internal_code: '0055', message: 'legalCaseId must be present and should be a string' },
    ASSIGNEE_ID: { internal_code: '0056', message: 'assigneeId must be present and should be a string' }
  },
  PLAN_ID: {
    PLAN_TYPE: { internal_code: '0057', message: 'planType must be present and should be a valid plan type' },
    PERIOD: { internal_code: '0058', message: 'period must be present and should be a valid period' }
  },
  API_IMPORT: {
    LEGAL_CASE_ID: { internal_code: '0059', message: 'legalCaseId must be present and should be a string' },
    WORKSPACE: { internal_code: '0060', message: 'workspace must be present and should be a string' }
  }
};
