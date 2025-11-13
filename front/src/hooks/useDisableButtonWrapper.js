import { useSelector } from 'react-redux';

import { MODALS } from '#redux/Modal/constants';
import { DISABLED_WORKSPACE_STATUSES, WORKSPACE_STATUS } from '#constants/subscriptions';

import { useModal } from './useModal';
import { useSubscriptionStatus } from './useSubscriptionStatus';

export const useDisableButtonWrapper = func => {
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const status = useSubscriptionStatus({
    ...currentWorkspace,
    onFreeTrial: currentWorkspace?.subscriptionStatus === WORKSPACE_STATUS.FREE_TRIAL
  });
  const { openModal } = useModal(MODALS.SUBSCRIBE);

  const onClick = DISABLED_WORKSPACE_STATUSES.includes(status) ? openModal : func;

  return onClick;
};
