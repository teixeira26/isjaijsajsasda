import i18next from 'i18next';

import { ROLES } from '#constants/users';
import { STATUS_BADGE_BGS } from '#components/StatusBadge/constants';

export const STATUS_STYLES = {
  [ROLES.LAWYER]: STATUS_BADGE_BGS.AQUA,
  [ROLES.ADMIN]: STATUS_BADGE_BGS.VIOLET
};

export const STATUS_LABEL = {
  [ROLES.LAWYER]: i18next.t('LawyerOnboarding:lawyer'),
  [ROLES.ADMIN]: i18next.t('LawyerOnboarding:admin')
};
