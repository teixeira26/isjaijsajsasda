import i18next from 'i18next';
import { string } from 'prop-types';
import { Trans } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useMemo } from 'react';

import { buildDateDDMMYYY } from '#utils/date';
import { useMount } from '#hooks/useMount';
import SubscriptionActions from '#redux/Subscriptions/actions';
import LoadingWrapper from '#components/LoadingWrapper';

function NextPaymentText({ period, plan, nextPaymentDate }) {
  const dispatch = useDispatch();
  const planInfo = useSelector(state => state.subscriptions.getSubscriptionPlan);
  const price = useMemo(() => planInfo?.plan?.amountInfo?.transaction_amount || 0, [planInfo]);
  useMount(() => {
    dispatch(SubscriptionActions.getSubscriptionPlan({ planType: plan, period }));
  });

  return (
    nextPaymentDate && (
      <LoadingWrapper loading={!price}>
        <Trans
          i18n={i18next}
          i18nKey={`Profile:${period}NextPayment`}
          values={{
            price,
            nextPaymentDate: buildDateDDMMYYY(new Date(nextPaymentDate))
          }}
          components={{ dec: <b /> }}
          shouldUnescape
        />
      </LoadingWrapper>
    )
  );
}

NextPaymentText.propTypes = {
  nextPaymentDate: string,
  period: string,
  plan: string
};

export default NextPaymentText;
