import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useMemo } from 'react';
import i18next from 'i18next';

import { useCheckoutQuery } from '../../hooks';

import SubscriptionActions from '#redux/Subscriptions/actions';
import useScript from '#hooks/useScript';
import { CHECKOUT_STATES } from '#constants/checkout';
import { useUbuntuToast } from '#hooks/useUbuntuToast';
import MixpanelService from '#services/MixpanelService';
import { MIXPANEL_EVENTS } from '#constants/mixpanel';
import { currentDate } from '#utils/date';
import { isSubscribed } from '#models/workspace';

import { renderCardPaymentBrick } from './utils';

export const useCheckout = ({ onSubmit: onSubmitAction, setCheckoutState }) => {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const planInfo = useSelector(state => state.subscriptions.getSubscriptionPlan);
  const price = useMemo(() => planInfo?.plan?.amountInfo?.transaction_amount, [planInfo]);
  const { planType, planVariant, isChangingPaymentMethod, isChangingSubscription } = useCheckoutQuery();
  const { showToast: createSubscriptionToast } = useUbuntuToast({
    title: i18next.t('CheckoutForm:subscriptionSuccessful'),
    subtitle: i18next.t('CheckoutForm:thankYouForChoosingUbuntu')
  });
  const { showToast: changePaymentMethodToast } = useUbuntuToast({
    title: i18next.t('CheckoutForm:paymentMethodChanged')
  });
  const { showToast: changeSubscriptionToast } = useUbuntuToast({
    title: i18next.t('CheckoutForm:subscriptionChanged')
  });

  useEffect(() => {
    dispatch(SubscriptionActions.getSubscriptionPlan({ planType, period: planVariant }));
  }, [planType, planVariant]);

  const onCreateSuccess = () => {
    createSubscriptionToast();
    MixpanelService.track(MIXPANEL_EVENTS.CHECKOUT_SUCCESSFUL, {
      userId: currentUser?.id,
      userSurname: currentUser?.surname,
      userEmail: currentUser?.email,
      workspaceId: currentUser?.workspace,
      workspaceName: currentWorkspace?.name,
      checkoutTimestamp: currentDate().toString(),
      userState: isSubscribed(currentWorkspace)
        ? i18next.t(
            `Mixpanel:${currentWorkspace?.mercadoPagoSubscription?.plan}${currentWorkspace?.mercadoPagoSubscription?.period}`
          )
        : i18next.t('Mixpanel:notSubscribed')
    });
  };

  const onSubmit = data => {
    if (isChangingPaymentMethod) {
      dispatch(SubscriptionActions.changePaymentMethod(data, setCheckoutState, changePaymentMethodToast));
    } else if (isChangingSubscription) {
      dispatch(
        SubscriptionActions.changeSubscriptionPlan(
          { ...data, ...currentUser, planType, period: planVariant },
          setCheckoutState,
          changeSubscriptionToast
        )
      );
    } else {
      dispatch(
        SubscriptionActions.createSubscription(
          { ...data, ...currentUser, planType, period: planVariant },
          setCheckoutState,
          onCreateSuccess
        )
      );
    }
    setCheckoutState(CHECKOUT_STATES.LOADING);
    onSubmitAction?.();
  };
  const { MercadoPago } = useScript(process.env.REACT_APP_MP_SDK_URL, 'MercadoPago');
  useEffect(() => {
    if (MercadoPago && currentUser && price) {
      const mp = new MercadoPago(process.env.REACT_APP_MP_PUBLIC_KEY, {
        locale: process.env.REACT_APP_MP_LOCALE
      });
      const bricksBuilder = mp.bricks();
      renderCardPaymentBrick({
        bricksBuilder,
        onSubmit,
        amount: price,
        currentUser
      });
    }
  }, [MercadoPago, currentUser, price]);

  return { price };
};
