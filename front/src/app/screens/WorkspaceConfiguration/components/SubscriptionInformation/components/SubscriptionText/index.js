import { shape, string } from 'prop-types';

import { isFreeTrialStatus } from '#models/workspace';

import { getComponentsByStatus, getFreeTrialText } from './utils';
import FreeTrialText from './components/FreeTrialText';

function SubscriptionText({ workspace, status }) {
  const freeTrialText = getFreeTrialText(workspace);
  const components = getComponentsByStatus(workspace);
  const SubscriptionTextComponent = components[status];
  return (
    <span className="text-base font-normal leading-6 text-neutral-700">
      {isFreeTrialStatus(status) ? (
        <FreeTrialText freeTrialText={freeTrialText} freeTrialEndDate={workspace?.freeTrialEndDate} />
      ) : (
        <SubscriptionTextComponent />
      )}
    </span>
  );
}

SubscriptionText.propTypes = {
  status: string,
  workspace: shape({
    mercadoPagoSubscription: shape({
      nextPaymentDate: string,
      plan: string
    })
  })
};

export default SubscriptionText;
