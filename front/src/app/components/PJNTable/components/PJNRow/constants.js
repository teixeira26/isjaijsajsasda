import i18next from 'i18next';

import { STATUS_BADGE_BGS } from '#components/StatusBadge/constants';

export const FILE_STATUS = {
  OFFICE: 'EN DESPACHO',
  TURN: 'GIRO',
  LETTER: 'EN LETRA'
};

export const FILE_STATUS_LABEL = {
  [FILE_STATUS.LETTER]: i18next.t('CaseStatus:letter'),
  [FILE_STATUS.OFFICE]: i18next.t('CaseStatus:office'),
  [FILE_STATUS.TURN]: i18next.t('CaseStatus:turn')
};

export const STATUS_STYLES = {
  [FILE_STATUS.OFFICE]: STATUS_BADGE_BGS.VIOLET,
  [FILE_STATUS.LETTER]: STATUS_BADGE_BGS.GREEN
};
