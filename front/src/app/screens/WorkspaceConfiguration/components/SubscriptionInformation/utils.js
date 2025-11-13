import i18next from 'i18next';

import { WORKSPACE_STATUS } from '#constants/subscriptions';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';
import { BADGE_STYLE_INTENTS } from '#components/Badge/constants';
import { isFreeTrialOver, isFreeTrialStatus } from '#models/workspace';

import { PROPS_BY_PLAN, PROPS_BY_STATUS } from './constants';

const getFreeTrialProps = freeTrialEndDate =>
  isFreeTrialOver({ freeTrialEndDate })
    ? {
        statusIntent: BADGE_STYLE_INTENTS.ERROR,
        statusText: i18next.t('Profile:freeTrialOver')
      }
    : {
        statusIntent: BADGE_STYLE_INTENTS.GRAY,
        statusText: i18next.t('Profile:freeTrial')
      };

const getNonFreeTrialProps = (subscriptionStatus, period) =>
  subscriptionStatus === WORKSPACE_STATUS.NORMAL
    ? PROPS_BY_PLAN[period]
    : PROPS_BY_STATUS[subscriptionStatus];

export const getSubscriptionProps = (
  { freeTrialEndDate, mercadoPagoSubscription: { period } },
  subscriptionStatus
) =>
  isFreeTrialStatus(subscriptionStatus)
    ? getFreeTrialProps(freeTrialEndDate)
    : getNonFreeTrialProps(subscriptionStatus, period);

export const getButtons = ({ subscriptionStatus, redirectToSubsPlansPage, redirectToSubsCancelPage }) => [
  {
    buttonChildren: i18next.t('Profile:seePlans'),
    stylized: true,
    className: '!w-[116px]',
    onClick: redirectToSubsPlansPage,
    key: i18next.t('Profile:seePlans')
  },
  {
    buttonChildren: i18next.t('Profile:cancelSubscription'),
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    className: `!w-[204px] ${
      subscriptionStatus !== WORKSPACE_STATUS.NORMAL &&
      subscriptionStatus !== WORKSPACE_STATUS.SUBSCRIPTION_PAUSED
        ? 'hidden'
        : ''
    }`,
    onClick: redirectToSubsCancelPage,
    key: i18next.t('Profile:cancelSubscription')
  }
];
