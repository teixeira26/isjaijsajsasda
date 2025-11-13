import i18next from 'i18next';

import { FILTER_TYPES } from '#components/FilterButton/constants';
import { EVIDENCE_STATUS } from '#constants/pjn/evidences';
import { MONGO_KEYS } from '#constants/query';

export const translate = key => i18next.t(`FileState:${key}`);

const GENERAL_PROPS = {
  field: 'state',
  label: translate('evidenceGroupName'),
  type: FILTER_TYPES.CHECKBOX
};

export const EXPERT_EVIDENCE_STATUS_FILTER = {
  ...GENERAL_PROPS,
  options: [
    {
      label: translate(EVIDENCE_STATUS.IN_PROCESS),
      value: [translate(EVIDENCE_STATUS.IN_PROCESS)],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate(EVIDENCE_STATUS.COMPLETED),
      value: [translate(EVIDENCE_STATUS.COMPLETED)],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate(EVIDENCE_STATUS.CONTESTED),
      value: [translate(EVIDENCE_STATUS.CONTESTED)],
      dbKey: MONGO_KEYS.IN
    }
  ]
};

// eslint-disable-next-line id-length
export const INFORMATIVE_EVIDENCE_STATUS_FILTER = {
  ...GENERAL_PROPS,
  options: [
    {
      label: translate(EVIDENCE_STATUS.IN_PROCESS),
      value: [translate(EVIDENCE_STATUS.IN_PROCESS)],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate(EVIDENCE_STATUS.ANSWERED),
      value: [translate(EVIDENCE_STATUS.ANSWERED)],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate(EVIDENCE_STATUS.REITERATED),
      value: [translate(EVIDENCE_STATUS.REITERATED)],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate(EVIDENCE_STATUS.CONTESTED),
      value: [translate(EVIDENCE_STATUS.CONTESTED)],
      dbKey: MONGO_KEYS.IN
    }
  ]
};

export const EXTRA_EVIDENCE_STATUS_FILTER = {
  ...GENERAL_PROPS,
  options: [
    {
      label: translate(EVIDENCE_STATUS.IN_PROCESS),
      value: [translate(EVIDENCE_STATUS.IN_PROCESS)],
      dbKey: MONGO_KEYS.IN
    },
    {
      label: translate(EVIDENCE_STATUS.FINALIZED),
      value: [translate(EVIDENCE_STATUS.FINALIZED)],
      dbKey: MONGO_KEYS.IN
    }
  ]
};
