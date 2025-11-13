import { getOptionsFromArray } from '#models/select';

const I18N_RESOURCE = 'Part';

export const PART_OPTIONS_IDS = {
  PLAINTIFF: 'plaintiff',
  DEFENDANT: 'defendant',
  OTHER: 'other'
};

export const PART_OPTIONS = getOptionsFromArray(I18N_RESOURCE, Object.values(PART_OPTIONS_IDS), false);
