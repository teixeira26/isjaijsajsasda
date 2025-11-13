import { LEGAL_SYSTEMS_TYPES } from './legalSystems.js';

import { authPJN } from '#interactors/pjn/pjn.js';

export const SYSTEM_AUTHENTICATION = {
  [LEGAL_SYSTEMS_TYPES.PJN]: authPJN
};
