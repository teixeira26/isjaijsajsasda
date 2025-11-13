import i18next from 'i18next';

import { EVIDENCE_STATUS } from '#constants/pjn/evidences';
import { STATUS_BADGE_BGS } from '#components/StatusBadge/constants';

const I18N_RESOURCE = 'FileState';

export const EVIDENCE_STATUS_LABEL = {
  IN_PROCESS: i18next.t(`${I18N_RESOURCE}:${EVIDENCE_STATUS.IN_PROCESS}`),
  FINALIZED: i18next.t(`${I18N_RESOURCE}:${EVIDENCE_STATUS.FINALIZED}`)
};

export const STATUS_STYLES = {
  [EVIDENCE_STATUS_LABEL.IN_PROCESS]: STATUS_BADGE_BGS.GREEN,
  [EVIDENCE_STATUS_LABEL.FINALIZED]: STATUS_BADGE_BGS.GRAY
};
