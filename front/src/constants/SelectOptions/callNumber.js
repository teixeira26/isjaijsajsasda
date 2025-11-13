import { getOptionsFromArray } from '#models/select';

const I18N_RESOURCE = 'CallNumber';

export const CALL_NUMBER_IDS = {
  FIRST_CALL: 'firstCall',
  SECOND_CALL: 'secondCall'
};

export const CALL_NUMBER_OPTIONS = getOptionsFromArray(I18N_RESOURCE, Object.values(CALL_NUMBER_IDS));
