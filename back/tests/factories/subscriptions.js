import { PLAN_MAX_IMPORTS } from '../../src/constants/subscriptions.js';
import Subscription from '../../src/models/mercadoPago/subscription.js';
import User from '../../src/models/users.js';
import Workspace from '../../src/models/workspaces.js';
import subscriptionObj from '../mocks/subscription.js';

import { createUser } from './users.js';

const { subscription: defaultSubscription } = subscriptionObj;

export const createSubscription = async (subscriptionUser, subscription = defaultSubscription) => {
  const user = subscriptionUser || (await createUser());
  return new Subscription({ ...subscription, lawyer: user.id }).save();
};

export const createSubscriptionWithUser = async (workspace, subscription = defaultSubscription) => {
  const user = (await User.findOne({})) || (await createUser());
  const newSubscription = new Subscription({ ...subscription, lawyer: user.id, workspace: workspace.id });
  await User.findOneAndUpdate({}, { $set: { mercadoPagoSubscription: newSubscription.id } });
  await Workspace.findByIdAndUpdate(workspace.id, {
    $set: {
      subscription: newSubscription.id,
      subscriptionStatus: newSubscription.status,
      maxCases: PLAN_MAX_IMPORTS[newSubscription.plan]
    }
  });
  return newSubscription.save();
};

export const mapExpectedSubscription = subscription => ({
  status: subscription.status,
  paymentMethodId: subscription.paymentMethodId,
  nextPaymentDate: subscription.nextPaymentDate?.toString?.(),
  chargedQuantity: subscription.chargedQuantity,
  chargedAmount: subscription.chargedAmount,
  lastChargedDate: subscription.lastChargedDate?.toString?.(),
  lastChargedAmount: subscription.lastChargedAmount,
  chargeStatus: subscription.chargeStatus,
  cardId: subscription.cardId
});

export const mapReceivedSubscription = subscription => ({
  status: subscription.status,
  paymentMethodId: subscription.payment_method_id,
  nextPaymentDate: subscription.next_payment_date?.toString?.(),
  chargedQuantity: subscription.summarized.charged_quantity,
  chargedAmount: subscription.summarized.charged_amount,
  lastChargedDate: subscription.summarized.last_charged_date?.toString?.(),
  lastChargedAmount: subscription.summarized.last_charged_amount,
  chargeStatus: subscription.summarized.semaphore,
  cardId: subscription.card_id
});
