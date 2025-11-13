import i18next from 'i18next';
import { useSelector } from 'react-redux';
import { useMemo } from 'react';

import BackButton from '#components/BackButton';
import mpLogo from '#assets/mp-logo.png';
import LoadingWrapper from '#components/LoadingWrapper';
import { SUBSCRIPTION_PLANS } from '#constants/subscriptions';

import PlanContainer from './components/PlanContainer';

function SubscriptionPlans() {
  const { currentWorkspaceLoading, currentWorkspace } = useSelector(state => state.workspaces);
  const hasLoaded = useMemo(() => !!currentWorkspace, [currentWorkspace]);
  const { BASIC, STANDARD, PREMIUM } = SUBSCRIPTION_PLANS;
  return (
    <LoadingWrapper loading={currentWorkspaceLoading && !hasLoaded}>
      <div className="h-screen w-full min-w-175 bg-neutral-100">
        <BackButton containerClassName="pl-[91px] pt-8 bg-neutral-100 mb-14" />
        <div className="flex w-full flex-col items-center justify-center gap-8">
          <h2 className="font-barlow text-2xl font-bold text-primary-300">
            {i18next.t('SubscriptionPlans:title')}
          </h2>
          <div className="flex h-full flex-row items-center justify-center gap-4">
            {[BASIC, STANDARD, PREMIUM].map(plan => (
              <PlanContainer key={plan} type={plan} />
            ))}
          </div>
          <div className="flex flex-row items-center justify-center gap-2">
            <img src={mpLogo} className="h-4 w-6" />
            <span className="text-sm font-normal text-neutral-700">
              {i18next.t('SubscriptionPlans:mercadoPagoPayment')}
            </span>
          </div>
        </div>
      </div>
    </LoadingWrapper>
  );
}

export default SubscriptionPlans;
