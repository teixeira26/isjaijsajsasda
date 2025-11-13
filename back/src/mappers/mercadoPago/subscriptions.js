import { addYears } from '@Zerf-dev/utils';

import { SUBSCRIPTION_PLANS_PERIOD } from '#constants/subscriptions.js';
import { addMonths, currentDate } from '#utils/date/index.js';
import { removeEmptyKeys } from '#utils/object/index.js';

const ADD_FUNCTIONS = {
  [SUBSCRIPTION_PLANS_PERIOD.MONTHLY]: addMonths,
  [SUBSCRIPTION_PLANS_PERIOD.ANNUAL]: addYears
};

export const mapNewSubscription = ({ user, planType, period }) => ({
  lawyer: user.id,
  workspace: user.workspace,
  nextPaymentDate: ADD_FUNCTIONS[period](currentDate(), 1),
  plan: planType,
  period
});

export const mapSubCreationResponse = ({ id, payment_method_id, status, card_id }) => ({
  mercadoPagoId: id,
  paymentMethodId: payment_method_id,
  status,
  cardId: card_id
});

export const mapSubUpdateResponse = ({
  next_payment_date,
  payment_method_id,
  status,
  summarized: { charged_quantity, charged_amount, last_charged_date, last_charged_amount, semaphore },
  card_id
}) =>
  removeEmptyKeys({
    nextPaymentDate: next_payment_date,
    paymentMethodId: payment_method_id,
    status,
    chargedQuantity: charged_quantity,
    chargedAmount: charged_amount,
    lastChargedDate: last_charged_date,
    lastChargedAmount: last_charged_amount,
    chargeStatus: semaphore,
    cardId: card_id
  });
