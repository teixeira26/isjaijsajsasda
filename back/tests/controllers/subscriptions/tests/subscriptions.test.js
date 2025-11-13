/* eslint-disable max-lines */
import '../../../mocks/index.js';
import { authRequest, generateToken, publicRequest } from '../../../helpers/request.js';
import { prepareTests } from '../../../helpers/tests.js';
import subscriptionObj from '../../../mocks/subscription.js';
import workspaceObj from '../../../mocks/workspace.js';
import userObj from '../../../mocks/user.js';
import paymentObj from '../../../mocks/payment.js';
import authorizedPaymentObj from '../../../mocks/authorizedPayment.js';
import User from '../../../../src/models/users.js';
import Subscription from '../../../../src/models/mercadoPago/subscription.js';
import Payment from '../../../../src/models/mercadoPago/payment.js';
import AuthorizedPayment from '../../../../src/models/mercadoPago/authorizedPayment.js';
import { buildDateDDMMYYY } from '../../../../src/utils/date/index.js';
import { createWorkspace } from '../../../factories/workspaces.js';
import {
  createSubscriptionWithUser,
  mapExpectedSubscription,
  mapReceivedSubscription
} from '../../../factories/subscriptions.js';
import { mapExpectedPayment, mapReceivedPayment } from '../../../factories/payments.js';
import {
  mapExpectedAuthorizedPayment,
  mapReceivedAuthorizedPayment
} from '../../../factories/authorizedPayments.js';
import { RECURRING_PAYMENT_VALIDATION } from '../../../../src/constants/payments.js';
import Workspace from '../../../../src/models/workspaces.js';
import {
  CANCEL_REASON_TYPES,
  PLAN_MAX_IMPORTS,
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_PLANS_PERIOD,
  SUBSCRIPTION_STATES
} from '../../../../src/constants/subscriptions.js';

let token = '';

const { subscriptionBody, subscription: defaultSubscription, subscriptionUpdate } = subscriptionObj;
const { paymentResponse } = paymentObj;
const { authorizedPaymentResponse } = authorizedPaymentObj;
const { workspace: defaultWorkspace } = workspaceObj;
const { ownerUser } = userObj;

const generateNewTokens = async () => {
  token = await generateToken(ownerUser.email, ownerUser);
  const user = await User.findOne({ email: ownerUser.email });
  const workspace = await createWorkspace(defaultWorkspace, user);
  await User.updateOne({ _id: user.id }, { workspace: workspace.id });
  await Subscription.createCollection();
  await Payment.createCollection();
  await AuthorizedPayment.createCollection();
};

describe('subscriptions controller', () => {
  prepareTests('ubuntuTestingSubscriptionsDB', generateNewTokens, generateNewTokens);

  const itShouldUpdateSubscription = async subscription => {
    const updatedSubscription = await Subscription.findById(subscription.id);
    const workspace = await Workspace.findOne({});

    const expectedSubscription = mapExpectedSubscription(updatedSubscription);
    const receivedResponse = mapReceivedSubscription(subscriptionUpdate);

    expect(expectedSubscription).toEqual(receivedResponse);
    expect(workspace.subscriptionStatus).toBe(updatedSubscription.status);
  };

  describe('create', () => {
    describe('missing fields', () => {
      it('should return an error if the token is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions', {
          payer: { email: subscriptionBody.payer.email },
          planType: subscriptionBody.planType,
          period: subscriptionBody.period
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0046');
        expect(response.body[0].message).toBe('token must be present and should be a string');
      });

      it('should return an error if the payer email is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions', {
          token: subscriptionBody.token,
          planType: subscriptionBody.planType,
          period: subscriptionBody.period
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0047');
        expect(response.body[0].message).toBe('payer.email must be present and should be a string');
      });

      it('should return an error if the planType is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions', {
          token: subscriptionBody.token,
          payer: { email: subscriptionBody.payer.email },
          period: subscriptionBody.period
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0048');
        expect(response.body[0].message).toBe('planType must be present and should be a string');
      });

      it('should return an error if the period is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions', {
          token: subscriptionBody.token,
          payer: { email: subscriptionBody.payer.email },
          planType: subscriptionBody.planType
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0054');
        expect(response.body[0].message).toBe('period must be present and should be a string');
      });
    });

    describe('valid fields', () => {
      it('should return ok', async () => {
        const response = await authRequest(token, 'post', '/subscriptions', subscriptionBody);

        expect(response.statusCode).toBe(201);
        expect(response.body.message).toBe('Subscription created successfully');
      });

      it('should create a subscription and assign it to user and workspace', async () => {
        await authRequest(token, 'post', '/subscriptions', subscriptionBody);

        const user = await User.findOne();
        const workspace = await Workspace.findOne();
        const subscription = await Subscription.findById(user.mercadoPagoSubscription);

        expect(subscription).not.toBeNull();
        expect(subscription.mercadoPagoId).toBe(defaultSubscription.mercadoPagoId);
        expect(subscription.plan).toBe(defaultSubscription.plan);
        expect(subscription.status).toBe(defaultSubscription.status);
        expect(subscription.paymentMethodId).toBe(defaultSubscription.paymentMethodId);
        expect(buildDateDDMMYYY(subscription.nextPaymentDate)).toBe(
          buildDateDDMMYYY(defaultSubscription.nextPaymentDate)
        );
        expect(subscription.period).toBe(defaultSubscription.period);
        expect(workspace.subscription.toString()).toBe(subscription.id.toString());
        expect(workspace.subscriptionStatus).toBe(subscription.status);
        expect(workspace.maxCases).toBe(PLAN_MAX_IMPORTS[defaultSubscription.plan]);
        expect(user.mercadoPagoSubscription.toString()).toBe(subscription.id.toString());
      });
    });
  });

  describe('cancel', () => {
    describe('missing fields', () => {
      it('should return an error if the type is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions/cancel');

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0049');
        expect(response.body[0].message).toBe('type must be present and should be a string');
      });
    });

    describe('valid fields', () => {
      it('should return ok', async () => {
        const workspace = await Workspace.findOne();
        await createSubscriptionWithUser(workspace);
        const response = await authRequest(token, 'post', '/subscriptions/cancel', {
          cancelReason: {
            type: 'foundOtherPlatform'
          }
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Subscription cancelled');
      });

      it('should cancel subscription and add cancelReason', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await authRequest(token, 'post', '/subscriptions/cancel', {
          cancelReason: {
            type: 'foundOtherPlatform'
          }
        });

        const updatedSubscription = await Subscription.findById(subscription.id);

        expect(updatedSubscription.status).toBe('cancelled');
        expect(updatedSubscription.cancelReason.type).toBe('foundOtherPlatform');
      });

      it('should update user freeTrialEndDate', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await authRequest(token, 'post', '/subscriptions/cancel', {
          cancelReason: {
            type: 'foundOtherPlatform'
          }
        });

        const updatedUser = await User.findOne({});
        expect(updatedUser.freeTrialEndDate.toString()).toBe(subscription.nextPaymentDate.toString());
      });

      it('should update workspace subscriptionStatus and freeTrialEndDate', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await authRequest(token, 'post', '/subscriptions/cancel', {
          cancelReason: {
            type: 'foundOtherPlatform'
          }
        });

        const updatedWorkspace = await Workspace.findOne({});
        expect(updatedWorkspace.subscriptionStatus).toBe('cancelled');
        expect(updatedWorkspace.freeTrialEndDate.toString()).toBe(subscription.nextPaymentDate.toString());
      });

      it('should fail if subscription does not exist', async () => {
        const response = await authRequest(token, 'post', '/subscriptions/cancel', {
          cancelReason: {
            type: 'foundOtherPlatform'
          }
        });

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1063');
        expect(response.body[0].message).toBe('The subscription with id undefined was not found');
      });
    });
  });

  describe('change payment method', () => {
    describe('errors', () => {
      it('should return an error if the subscription does not exist', async () => {
        const response = await authRequest(token, 'post', '/subscriptions/paymentMethod', {
          token: 'asdfsaf'
        });

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1063');
        expect(response.body[0].message).toBe('The subscription with id undefined was not found');
      });

      it('should return an error if sending current card', async () => {
        const workspace = await Workspace.findOne();
        await createSubscriptionWithUser(workspace);
        const response = await authRequest(token, 'post', '/subscriptions/paymentMethod', {
          token: 'current_card'
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1065');
        expect(response.body[0].message).toBe('Payment method is the same');
      });
    });

    describe('success', () => {
      it('should return ok', async () => {
        const workspace = await Workspace.findOne();
        await createSubscriptionWithUser(workspace);
        const response = await authRequest(token, 'post', '/subscriptions/paymentMethod', {
          token: 'asdasdd'
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Payment method changed successfully');
      });

      it('should change payment method', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await authRequest(token, 'post', '/subscriptions/paymentMethod', {
          token: 'asdasdd'
        });

        const updatedSubscription = await Subscription.findById(subscription.id);

        expect(updatedSubscription.cardId).not.toBe(subscription.cardId);
      });

      it('should authorize subscription', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace, {
          ...defaultSubscription,
          status: 'paused'
        });
        await authRequest(token, 'post', '/subscriptions/paymentMethod', {
          token: 'asdasdd'
        });

        const updatedSubscription = await Subscription.findById(subscription.id);
        const updatedWorkspace = await Workspace.findById(workspace.id);

        expect(updatedSubscription.status).toBe('authorized');
        expect(updatedWorkspace.subscriptionStatus).toBe('authorized');
      });
    });
  });

  describe('change subscription plan', () => {
    describe('valid requests', () => {
      const newSubscriptionBody = {
        ...subscriptionBody,
        planType: SUBSCRIPTION_PLANS.PREMIUM,
        period: SUBSCRIPTION_PLANS_PERIOD.MONTHLY
      };

      it('should return ok', async () => {
        const workspace = await Workspace.findOne();
        await createSubscriptionWithUser(workspace);
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', newSubscriptionBody);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe('Subscription plan changed successfully');
      });

      it('should change subscription plan', async () => {
        const workspace = await Workspace.findOne();
        await createSubscriptionWithUser(workspace);
        const oldSubscription = await Subscription.findOne({});
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', newSubscriptionBody);

        const updatedWorkspace = await Workspace.findById(workspace.id);
        const updatedUser = await User.findOne({});
        const updatedSubscription = await Subscription.findById(updatedUser.mercadoPagoSubscription);

        expect(response.statusCode).toBe(200);
        expect(oldSubscription.id.toString()).not.toBe(updatedSubscription.id.toString());
        expect(updatedWorkspace.subscriptionStatus).toBe(SUBSCRIPTION_STATES.AUTHORIZED);
        expect(updatedWorkspace.subscription.toString()).toBe(updatedSubscription.id.toString());
        expect(updatedWorkspace.maxCases).toBe(PLAN_MAX_IMPORTS[newSubscriptionBody.planType]);
        expect(updatedSubscription.plan).toBe(newSubscriptionBody.planType);
        expect(updatedSubscription.period).toBe(newSubscriptionBody.period);
      });

      it('should cancel old subscription', async () => {
        const workspace = await Workspace.findOne();
        await createSubscriptionWithUser(workspace);
        const oldSubscription = await Subscription.findOne({});
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', newSubscriptionBody);

        const updatedOldSubscription = await Subscription.findById(oldSubscription.id);

        expect(response.statusCode).toBe(200);
        expect(updatedOldSubscription.status).toBe(SUBSCRIPTION_STATES.CANCELLED);
        expect(updatedOldSubscription.cancelReason.type).toBe(CANCEL_REASON_TYPES.CHANGE_PLAN);
      });
    });

    describe('invalid requests', () => {
      it('should return an error if the subscription does not exist', async () => {
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', subscriptionBody);

        expect(response.statusCode).toBe(404);
        expect(response.body[0].internal_code).toBe('1064');
        expect(response.body[0].message).toBe('The subscription with id undefined was not found');
      });

      it('should return an error if plan to change is the same as current plan', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', {
          ...subscriptionBody,
          planType: subscription.plan,
          period: subscription.period
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('1064');
        expect(response.body[0].message).toBe('Plan and period cannot be the same');
      });

      it('should return an error if the token is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', {
          payer: { email: subscriptionBody.payer.email },
          planType: subscriptionBody.planType,
          period: subscriptionBody.period
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0046');
        expect(response.body[0].message).toBe('token must be present and should be a string');
      });

      it('should return an error if the payer email is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', {
          token: subscriptionBody.token,
          planType: subscriptionBody.planType,
          period: subscriptionBody.period
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0047');
        expect(response.body[0].message).toBe('payer.email must be present and should be a string');
      });

      it('should return an error if the planType is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', {
          token: subscriptionBody.token,
          payer: { email: subscriptionBody.payer.email },
          period: subscriptionBody.period
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0048');
        expect(response.body[0].message).toBe('planType must be present and should be a string');
      });

      it('should return an error if the period is missing', async () => {
        const response = await authRequest(token, 'post', '/subscriptions/changePlan', {
          token: subscriptionBody.token,
          payer: { email: subscriptionBody.payer.email },
          planType: subscriptionBody.planType
        });

        expect(response.statusCode).toBe(400);
        expect(response.body[0].internal_code).toBe('0054');
        expect(response.body[0].message).toBe('period must be present and should be a string');
      });
    });
  });

  describe('mp webhook', () => {
    describe('subscription_preapproval', () => {
      it('should return ok', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        const response = await publicRequest('post', '/api/mercado_pago', {
          action: 'updated',
          data: { id: subscription.mercadoPagoId },
          type: 'subscription_preapproval'
        });

        expect(response.statusCode).toBe(200);
      });

      it('should update subscription', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await publicRequest('post', '/api/mercado_pago', {
          action: 'updated',
          data: { id: subscription.mercadoPagoId },
          type: 'subscription_preapproval'
        });

        await itShouldUpdateSubscription(subscription);
      });
    });
    describe('payment', () => {
      it('should return ok', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        const response = await publicRequest('post', '/api/mercado_pago', {
          action: 'created',
          data: { id: subscription.id.toString() },
          type: 'payment'
        });

        expect(response.statusCode).toBe(200);
      });

      it('should update subscription from payment', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await publicRequest('post', '/api/mercado_pago', {
          action: 'created',
          data: { id: subscription.id.toString() },
          type: 'payment'
        });

        await itShouldUpdateSubscription(subscription);
      });

      it('should create payment', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await publicRequest('post', '/api/mercado_pago', {
          action: 'created',
          data: { id: subscription.id.toString() },
          type: 'payment'
        });
        const payment = await Payment.findOne({ mercadoPagoId: paymentResponse.id });
        const expectedPayment = mapExpectedPayment(payment);
        const receivedResponse = mapReceivedPayment(paymentResponse);

        expect(payment).not.toBeNull();
        expect(expectedPayment).toEqual(receivedResponse);
        expect(payment.subscription.toString()).toEqual(subscription.id.toString());
      });

      it('should only update last four digits when external reference is recurring payment validation', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await publicRequest('post', '/api/mercado_pago', {
          action: 'created',
          data: { id: RECURRING_PAYMENT_VALIDATION },
          type: 'payment'
        });

        const updatedSubscription = await Subscription.findById(subscription.id);
        const paymentsAmount = await Payment.countDocuments();

        expect(paymentsAmount).toBe(0);
        expect(updatedSubscription.cardLastFourDigits).toBe('1234');
      });
    });

    describe('authorized payment', () => {
      it('should return ok', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        const response = await publicRequest('post', '/api/mercado_pago', {
          action: 'created',
          data: { id: subscription.id.toString() },
          type: 'subscription_authorized_payment'
        });

        expect(response.statusCode).toBe(200);
      });

      it('should update subscription from authorized payment', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await publicRequest('post', '/api/mercado_pago', {
          action: 'created',
          data: { id: subscription.id.toString() },
          type: 'subscription_authorized_payment'
        });

        await itShouldUpdateSubscription(subscription);
      });

      it('should create payment', async () => {
        const workspace = await Workspace.findOne();
        const subscription = await createSubscriptionWithUser(workspace);
        await publicRequest('post', '/api/mercado_pago', {
          action: 'created',
          data: { id: subscription.id.toString() },
          type: 'subscription_authorized_payment'
        });
        const authorizedPayment = await AuthorizedPayment.findOne({
          mercadoPagoId: authorizedPaymentResponse.id
        });
        const expectedAuthorizedPayment = mapExpectedAuthorizedPayment(authorizedPayment);
        const receivedResponse = mapReceivedAuthorizedPayment(authorizedPaymentResponse);

        expect(authorizedPayment).not.toBeNull();
        expect(expectedAuthorizedPayment).toEqual(receivedResponse);
        expect(authorizedPayment.subscription.toString()).toEqual(subscription.id.toString());
      });
    });
  });
});
