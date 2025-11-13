import { Invoice, Payment, PreApproval, PreApprovalPlan } from 'mercadopago';

import { mercadoPagoClient } from '#config/mercadoPago.js';
import { SUBSCRIPTION_PLANS_IDS, SUBSCRIPTION_STATES } from '#constants/subscriptions.js';
import RequestError from '#errors/request.js';

export const getSubscriptionPlanId = ({ planType, period }) => SUBSCRIPTION_PLANS_IDS[period][planType];
export const getSubcriptionBackUrl = () => `${process.env.FRONTEND_URL}/profile`;

export const getPreapprovalPlan = preApprovalPlanId => {
  const preapprovalPlan = new PreApprovalPlan(mercadoPagoClient);

  return preapprovalPlan.get({ preApprovalPlanId });
};

export const getAuthorizedPayment = id => {
  const invoice = new Invoice(mercadoPagoClient);

  return invoice.get({ id });
};

export const getPayment = id => {
  const payment = new Payment(mercadoPagoClient);

  return payment.get({ id });
};

export const getMPSubscription = id => {
  const preapproval = new PreApproval(mercadoPagoClient);

  return preapproval.get({ id });
};

export const cancelMPSubscription = id => {
  const preapproval = new PreApproval(mercadoPagoClient);

  return id ? preapproval.update({ id, status: SUBSCRIPTION_STATES.CANCELLED }) : Promise.resolve();
};

const rejectMPError = err =>
  Promise.reject(new RequestError({ ...err, code: err.status === 401 ? 400 : err.status }));

export const createMPSubcription = ({ token, payer, planType, period }, subscription) => {
  const preapproval = new PreApproval(mercadoPagoClient);

  return preapproval
    .create({
      body: {
        preapproval_plan_id: getSubscriptionPlanId({ planType, period }),
        card_token_id: token,
        external_reference: subscription.id.toString(),
        payer_email: payer.email,
        back_url: getSubcriptionBackUrl()
      }
    })
    .catch(rejectMPError);
};

export const updateMPSubscription = ({ token }, subscription) => {
  const preapproval = new PreApproval(mercadoPagoClient);

  return preapproval
    .update({
      id: subscription.mercadoPagoId,
      body: { card_token_id: token, status: SUBSCRIPTION_STATES.AUTHORIZED }
    })
    .catch(rejectMPError);
};

export const changeMPSubscriptionStatus = (subscription, status) => {
  const preapproval = new PreApproval(mercadoPagoClient);

  return preapproval
    .update({
      id: subscription.mercadoPagoId,
      body: { status }
    })
    .catch(rejectMPError);
};
