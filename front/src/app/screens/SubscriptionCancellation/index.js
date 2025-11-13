import i18next from 'i18next';
import { useDispatch, useSelector } from 'react-redux';

import subscriptionActions from '#redux/Subscriptions/actions';
import BackButton from '#components/BackButton';
import FormWrapper from '#components/FormWrapper';
import { useUbuntuToast } from '#hooks/useUbuntuToast';
import MixpanelService from '#services/MixpanelService';
import { MIXPANEL_EVENTS } from '#constants/mixpanel';
import { currentDate } from '#utils/date';

import styles from './styles.module.scss';
import { getCancellationFormComponents, getSubmitButton } from './utils';

function SubscriptionCancellation() {
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { cancelSubscriptionLoading } = useSelector(state => state.subscriptions);
  const { showToast } = useUbuntuToast({
    title: i18next.t('SubscriptionCancellation:cancellationSuccessful')
  });
  const dispatch = useDispatch();
  const onSuccess = () => {
    showToast();
    MixpanelService.track(MIXPANEL_EVENTS.CANCELLED_SUBSCRIPTION, {
      userId: currentUser?.id,
      userSurname: currentUser?.surname,
      userEmail: currentUser?.email,
      workspaceId: currentUser?.workspace,
      workspaceName: currentWorkspace?.name,
      subscriptionCancelTimestamp: currentDate().toString(),
      userState: i18next.t(
        `Mixpanel:${currentWorkspace?.mercadoPagoSubscription?.plan}${currentWorkspace?.mercadoPagoSubscription?.period}`
      )
    });
  };

  const onSubmit = ({ cancelReason: { type, description } }) =>
    dispatch(subscriptionActions.cancelSubscription({ cancelReason: { type, description } }, onSuccess));

  return (
    <div className={styles.container}>
      <BackButton containerClassName={styles.backContainer} />
      <h3 className={styles.titleText}>{i18next.t('SubscriptionCancellation:title')}</h3>
      <p className={styles.subtitleText}>{i18next.t('SubscriptionCancellation:subtitle')}</p>
      <FormWrapper
        onSubmit={onSubmit}
        getComponents={getCancellationFormComponents}
        getButtons={getSubmitButton(cancelSubscriptionLoading)}
        formContainerClassName={styles.formContainer}
        buttonsContainerClassName={styles.fullWidth}
      />
    </div>
  );
}

export default SubscriptionCancellation;
