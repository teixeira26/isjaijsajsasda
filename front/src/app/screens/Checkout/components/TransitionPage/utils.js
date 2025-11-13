import i18next from 'i18next';

import { CHECKOUT_STATES } from '#constants/checkout';
import Loading from '#components/LoadingWrapper/components/Loading';
import loadingAnimation from '#assets/lottie-animations/loading.json';
import { ReactComponent as Success } from '#assets/payment-success.svg';
import { ReactComponent as Fail } from '#assets/payment-error.svg';

import styles from './styles.module.scss';

export const getTransitionProps = ({ state, isChangingPaymentMethod }) => {
  const { loadingTitle, successTitle, failedTitle } = isChangingPaymentMethod
    ? {
        loadingTitle: i18next.t('TransitionPage:updatingPaymentMethod'),
        successTitle: i18next.t('TransitionPage:paymentMethodUpdated'),
        failedTitle: i18next.t('TransitionPage:paymentMethodUpdateFailed')
      }
    : {
        loadingTitle: i18next.t('TransitionPage:processingPayment'),
        successTitle: i18next.t('TransitionPage:paymentSuccess'),
        failedTitle: i18next.t('TransitionPage:paymentFailed')
      };

  return {
    [CHECKOUT_STATES.LOADING]: {
      Picture: () => (
        <Loading
          className={styles.loading}
          animation={loadingAnimation}
          lottieStyle={{ height: '60px', width: '140px', margin: '0' }}
        />
      ),
      title: loadingTitle,
      subtitle: i18next.t('TransitionPage:thisCanTakeAWhile')
    },
    [CHECKOUT_STATES.SUCCESS]: {
      Picture: Success,
      title: successTitle,
      subtitle: i18next.t('TransitionPage:redirectingToUbuntu')
    },
    [CHECKOUT_STATES.FAILED]: {
      Picture: Fail,
      title: failedTitle,
      subtitle: i18next.t('TransitionPage:tryAgain'),
      linkText: i18next.t('TransitionPage:goBackToCheckout')
    }
  }[state];
};
