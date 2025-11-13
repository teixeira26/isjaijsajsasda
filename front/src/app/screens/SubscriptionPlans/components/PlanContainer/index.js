import i18next from 'i18next';
import { string } from 'prop-types';

import BenefitsContainer from '../BenefitsContainer';
// import VariantSelector from '../VariantSelector';

import { ReactComponent as Subscribed } from '#assets/subscribed.svg';
import StyledButton from '#components/StyledButton';
import { BUTTON_SIZES } from '#components/StyledButton/constants';
// import { SUBSCRIPTION_VARIANTS_LIST } from './constants';
import LoadingWrapper from '#components/LoadingWrapper';

import { usePlanVariant } from './hooks';
import { annualPrice, getPlanBenefits } from './utils';

function PlanContainer({ type }) {
  const { price, subscribe, isSubscribedToPlan } = usePlanVariant(type);
  return (
    <LoadingWrapper loading={price === 0}>
      <div className="flex h-128 w-96 flex-col items-center justify-between gap-3 rounded-lg bg-white px-4 py-6 shadow-2xl">
        <div className="flex h-12 flex-col items-center justify-start gap-4">
          <span className="text-center font-barlow text-xl font-bold text-neutral-700">
            {i18next.t(`SubscriptionPlans:${type}Subscription`)}
          </span>
          {/*
        // TODO: Uncomment when annual subscriptions are enabled
        <VariantSelector
        planVariant={planVariant}
        setPlanVariant={setPlanVariant}
        variants={SUBSCRIPTION_VARIANTS_LIST}
      /> */}
        </div>
        <div>
          <div className="flex flex-row items-center justify-center gap-1 px-0 py-3">
            <span className="text-center font-barlow text-2xl font-bold text-primary-300">
              {i18next.t('SubscriptionPlans:priceSign')}
            </span>
            <span className="text-center font-barlow text-5xl font-bold leading-10 text-primary-300">
              {price}
            </span>
            <span className="text-center text-sm font-normal text-neutral-700">
              {i18next.t('SubscriptionPlans:perMonth')}
            </span>
          </div>
          <span className="text-center text-xs text-neutral-600">
            {i18next.t('SubscriptionPlans:includedIVA')}
          </span>
        </div>
        <div className="flex flex-col items-center justify-center">
          <span className="flex flex-row items-center justify-center gap-1 text-sm font-bold text-neutral-700">
            {i18next.t('SubscriptionPlans:totalPayment')}
          </span>
          <span className="flex flex-row items-center justify-center text-sm font-normal text-neutral-700">
            {i18next.t('SubscriptionPlans:totalPrice')}
            <span>{annualPrice(price)}</span>
          </span>
        </div>
        <BenefitsContainer benefits={getPlanBenefits(type)} />
        {isSubscribedToPlan ? (
          <div className="flex flex-row items-center justify-center gap-2 px-4 py-[14px]">
            <Subscribed />
            <span className="text-2xl font-bold text-primary-300">
              {i18next.t('SubscriptionPlans:subscribed')}
            </span>
          </div>
        ) : (
          <StyledButton size={BUTTON_SIZES.MEDIUM} className="!px-4 !py-[14px]" onClick={subscribe}>
            <span className="text-xl font-bold text-white">{i18next.t('SubscriptionPlans:subscribe')}</span>
          </StyledButton>
        )}
      </div>
    </LoadingWrapper>
  );
}

PlanContainer.propTypes = {
  type: string
};

export default PlanContainer;
