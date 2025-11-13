import i18next from 'i18next';

import { WORKSPACE_STATUS } from '#constants/subscriptions';
import { isFreeTrialOver } from '#models/workspace';

import NextPaymentText from './components/NextPaymentText';
import SubscriptionCancelledText from './components/SubscriptionCancelledText';
import SubscriptionOverText from './components/SubscriptionOverText';

export const getFreeTrialText = workspace =>
  isFreeTrialOver(workspace)
    ? i18next.t('Profile:yourFreeTrialExpired')
    : i18next.t('Profile:yourFreeTrialExpires');

export const getComponentsByStatus = ({
  mercadoPagoSubscription: { nextPaymentDate, plan, period },
  freeTrialEndDate
}) => ({
  [WORKSPACE_STATUS.NORMAL]: () => (
    <NextPaymentText plan={plan} period={period} nextPaymentDate={nextPaymentDate} />
  ),
  [WORKSPACE_STATUS.SUBSCRIPTION_CANCELLED]: () => <SubscriptionCancelledText endDate={freeTrialEndDate} />,
  [WORKSPACE_STATUS.SUBSCRIPTION_OVER]: () => (
    <SubscriptionOverText
      title={i18next.t('Profile:yourSubscriptionIsOver')}
      subtitle={i18next.t('Profile:getANewPlan')}
    />
  ),
  [WORKSPACE_STATUS.SUBSCRIPTION_PAUSED]: () => (
    <SubscriptionOverText
      title={i18next.t('Profile:couldNotProcessPayment')}
      subtitle={i18next.t('Profile:checkPaymentMethod')}
    />
  )
});
