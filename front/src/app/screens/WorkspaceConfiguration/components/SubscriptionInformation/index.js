/* eslint-disable no-negated-condition */
import i18next from 'i18next';
import { useSelector } from 'react-redux';

import { ROUTES } from '#constants/routes';
import ButtonsContainer from '#components/ButtonsContainer';
import { useSubscriptionStatus } from '#hooks/useSubscriptionStatus';
import { PAID_SUBSCRIPTION_STATUSES } from '#constants/subscriptions';
import Badge from '#components/Badge';
import { isFreeTrialStatus, isOwner } from '#models/workspace';
import { useRedirect } from '#hooks/useRedirect';

import { getButtons, getSubscriptionProps } from './utils';
import SubscriptionText from './components/SubscriptionText';
import PaymentMethod from './components/PaymentMethod';

function SubscriptionInformation() {
  const user = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const subscriptionStatus = useSubscriptionStatus(currentWorkspace);
  const handleRedirect = useRedirect();
  const redirectToSubsPlansPage = handleRedirect(ROUTES.SUBSCRIPTION_PLANS.path);
  const redirectToSubsCancelPage = handleRedirect(ROUTES.SUBSCRIPTION_CANCELLATION.path);
  const { statusIntent, statusText } = getSubscriptionProps(currentWorkspace, subscriptionStatus);
  return (
    <div className="my-8 flex flex-row justify-start">
      <h3 className="flex h-9 w-96 flex-row items-center text-xl font-bold text-neutral-700">
        {i18next.t('WorkspaceConfiguration:subscriptionTitle')}
      </h3>
      <div className="flex flex-col gap-6">
        {isFreeTrialStatus(subscriptionStatus) ? (
          <Badge intent={statusIntent} value={statusText} className="m-0 !w-auto max-w-max" />
        ) : (
          <div className="flex h-8 flex-row items-center gap-4">
            <Badge
              value={i18next.t(
                `SubscriptionPlans:${currentWorkspace?.mercadoPagoSubscription?.plan}Subscription`
              )}
              className="!m-0"
            />
            <Badge intent={statusIntent} value={statusText} className="m-0 !w-auto max-w-max" />
          </div>
        )}
        {isOwner(user?.role?.type) && (
          <>
            <SubscriptionText workspace={currentWorkspace} status={subscriptionStatus} />
            {PAID_SUBSCRIPTION_STATUSES.includes(subscriptionStatus) && (
              <PaymentMethod workspace={currentWorkspace} />
            )}
            <ButtonsContainer
              containerClassName="flex flex-row gap-4"
              buttons={getButtons({
                subscriptionStatus,
                redirectToSubsPlansPage,
                redirectToSubsCancelPage
              })}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default SubscriptionInformation;
