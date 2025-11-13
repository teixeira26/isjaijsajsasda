import { getOptionsFromArray } from '#models/select';

const I18N_RESOURCE = 'DiligenceStatus';

export const DILIGENCE_STATUS_IDS = {
  DILIGENCED: 'diligenced',
  NOTIFIED: 'notified',
  NOT_NOTIFIED: 'notNotified'
};

export const DILIGENCE_STATUS_OPTIONS = getOptionsFromArray(
  I18N_RESOURCE,
  Object.values(DILIGENCE_STATUS_IDS)
);
