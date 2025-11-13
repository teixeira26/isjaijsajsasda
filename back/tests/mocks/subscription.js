import { addMonths, currentDate } from '../../src/utils/date/index.js';

export const defaultSubscriptionDate = new Date(2026, 1, 1);

export default {
  subscription: {
    mercadoPagoId: 'mercadoPagoId123',
    paymentMethodId: 'debvisa',
    nextPaymentDate: addMonths(currentDate(), 1),
    status: 'authorized',
    plan: 'basic',
    period: 'monthly',
    cardId: 123456
  },
  subscriptionBody: {
    token: 'asd123',
    payer: {
      email: 'user@email.com'
    },
    planType: 'basic',
    period: 'monthly'
  },
  subscriptionResponse: {
    id: 'mercadoPagoId123',
    payment_method_id: 'debvisa',
    status: 'authorized',
    card_id: 123456
  },
  subscriptionUpdate: {
    payment_method_id: 'creditCard',
    status: 'authorized',
    next_payment_date: defaultSubscriptionDate,
    summarized: {
      charged_quantity: 6,
      charged_amount: 1000,
      last_charged_date: defaultSubscriptionDate,
      last_charged_amount: 100,
      semaphore: 'green'
    },
    card_id: 789012
  }
};
