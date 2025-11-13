import i18next from 'i18next';

import { WORKSPACE_STATUS, SUBSCRIPTION_VARIANTS } from '#constants/subscriptions';
import { BADGE_STYLE_INTENTS } from '#components/Badge/constants';

export const PROPS_BY_PLAN = {
  [SUBSCRIPTION_VARIANTS.MONTHLY]: {
    statusIntent: BADGE_STYLE_INTENTS.GRAY,
    statusText: i18next.t('Profile:monthlyPayment')
  },
  [SUBSCRIPTION_VARIANTS.ANNUAL]: {
    statusIntent: BADGE_STYLE_INTENTS.GRAY,
    statusText: i18next.t('Profile:annualPayment')
  }
};

export const PROPS_BY_STATUS = {
  [WORKSPACE_STATUS.SUBSCRIPTION_CANCELLED]: {
    statusIntent: BADGE_STYLE_INTENTS.GRAY,
    statusText: i18next.t('Profile:subscriptionCancelled')
  },
  [WORKSPACE_STATUS.SUBSCRIPTION_OVER]: {
    statusIntent: BADGE_STYLE_INTENTS.GRAY,
    statusText: i18next.t('Profile:subscriptionOver')
  },
  [WORKSPACE_STATUS.SUBSCRIPTION_PAUSED]: {
    statusIntent: BADGE_STYLE_INTENTS.GRAY,
    statusText: i18next.t('Profile:subscriptionPaused')
  }
};
