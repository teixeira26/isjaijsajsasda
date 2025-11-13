import { CASES_TYPES } from '../../src/constants/cases.js';

export default {
  pjnCase: {
    isFavorite: false,
    isImported: false,
    isArchived: false,
    caseType: {
      type: CASES_TYPES.PJN_FILE,
      typeFields: {
        number: '015926/1992',
        jurisdiction: 'COM',
        dependence: 'JUZGADO CIVIL 85',
        cover: 'aCover',
        lastAction: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)',
        particularNotificationConfig: {}
      }
    }
  },
  pjnCaseWithOtherCover: {
    isFavorite: false,
    isImported: false,
    isArchived: false,
    caseType: {
      type: CASES_TYPES.PJN_FILE,
      typeFields: {
        number: '015926/1991',
        jurisdiction: 'CIV',
        dependence: 'JUZGADO CIVIL 87',
        cover: 'Other',
        lastAction: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)'
      }
    }
  },
  pjnCaseWithOtherDependence: {
    isFavorite: false,
    isImported: false,
    isArchived: false,
    caseType: {
      type: CASES_TYPES.PJN_FILE,
      typeFields: {
        number: '015926/1991',
        jurisdiction: 'CIV',
        dependence: 'Other',
        cover: 'aCover',
        lastAction: 'Sun Aug 01 2021 15:00:00 GMT-0300 (hora estándar de Argentina)'
      }
    }
  }
};
