import { mapToOptions } from '#components/Select/utils';

import { PJN_JURISDICTION_VALUES } from './constants';

export const createJurisdictionOptions = () =>
  mapToOptions(PJN_JURISDICTION_VALUES, key => PJN_JURISDICTION_VALUES[key]);
