import errors from './errors.js';

import { JURISDICTION_VALUES } from '#constants/pjn/files.js';
import { isPositiveNumber } from '#utils/string/index.js';

export default {
  number: {
    in: ['body'],
    custom: {
      options: isPositiveNumber
    },
    errorMessage: errors.PUBLIC_SEARCH.NUMBER
  },
  year: {
    in: ['body'],
    isLength: {
      options: { min: 4, max: 4 }
    },
    errorMessage: errors.PUBLIC_SEARCH.YEAR
  },
  jurisdiction: {
    in: ['body'],
    custom: {
      options: value => parseInt(value) >= 0 && parseInt(value) < Object.values(JURISDICTION_VALUES).length
    },
    errorMessage: errors.PUBLIC_SEARCH.JURISDICTION
  }
};
