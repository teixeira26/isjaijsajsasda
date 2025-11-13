import { push } from 'connected-react-router';
import { useDispatch, useSelector } from 'react-redux';
import { useState, useMemo, useEffect } from 'react';

import { ROUTES } from '#constants/routes';
import { SUBSCRIPTION_VARIANTS } from '#constants/subscriptions';
import { isSubscribed } from '#models/workspace';
import SubscriptionActions from '#redux/Subscriptions/actions';

export const usePlanVariant = type => {
  const dispatch = useDispatch();
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const [planVariant, setPlanVariant] = useState(SUBSCRIPTION_VARIANTS.MONTHLY);
  const [price, setPrice] = useState(0);
  const isSubscribedToPlan = useMemo(
    () =>
      isSubscribed(currentWorkspace) &&
      type === currentWorkspace?.mercadoPagoSubscription?.plan &&
      planVariant === currentWorkspace?.mercadoPagoSubscription?.period,
    [currentWorkspace, planVariant, type]
  );

  useEffect(() => {
    dispatch(
      SubscriptionActions.getSubscriptionPlan({ planType: type, period: planVariant }, response =>
        setPrice(response.plan.amountInfo.transaction_amount)
      )
    );
  }, [planVariant]);

  const subscribe = () =>
    dispatch(
      push(
        ROUTES.CHECKOUT.path.concat(
          `?plan=${planVariant}-${type}${isSubscribed(currentWorkspace) ? '&changeSubscription=true' : ''}`
        )
      )
    );
  return {
    price,
    subscribe,
    planVariant,
    setPlanVariant,
    isSubscribedToPlan
  };
};
