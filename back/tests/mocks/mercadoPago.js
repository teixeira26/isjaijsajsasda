/* eslint-disable no-unused-vars */
import subscriptionObj from './subscription.js';
import paymentObj from './payment.js';
import authorizedPaymentObj from './authorizedPayment.js';

const { subscriptionResponse: mockSubscription, subscriptionUpdate: mockUpdate } = subscriptionObj;
const { paymentResponse: mockPayment } = paymentObj;
const { authorizedPaymentResponse: mockAuthorizedPayment } = authorizedPaymentObj;

jest.mock('../../src/config/mercadoPago.js', () => ({
  initMercadoPago: jest.fn()
}));

const updateJestFn = () =>
  jest.fn(({ token: card_token_id, ...values }, { id }) =>
    Promise.resolve({
      ...mockUpdate,
      ...values,
      card_token_id,
      ...(card_token_id === 'current_card' ? { card_id: 123456 } : {})
    })
  );

jest.mock('../../src/services/mercadopago.js', () => ({
  getPreapprovalPlan: jest.fn(),
  getMPSubscription: jest.fn().mockResolvedValue(mockUpdate),
  cancelMPSubscription: jest.fn().mockResolvedValue(),
  createMPSubcription: jest.fn().mockResolvedValue(mockSubscription),
  updateMPSubscription: updateJestFn(),
  changeMPSubscriptionStatus: updateJestFn(),
  getPayment: jest.fn(subscriptionId =>
    Promise.resolve({ ...mockPayment, external_reference: subscriptionId })
  ),
  getAuthorizedPayment: jest.fn(subscriptionId =>
    Promise.resolve({ ...mockAuthorizedPayment, external_reference: subscriptionId })
  )
}));
