import { logger } from '#logger';

import { composePromises } from '#utils/promises.js';
import { catchRequest, endRequest } from '#helpers/request.js';
import {
  cancelAndCreateNewSubscription,
  cancelSubscriptionOfUser,
  createAndUpdateSubscription,
  obtainDataFromMPSubscription,
  updatePaymentMethod
} from '#interactors/mercadoPago/subscriptions.js';
import { MP_WEBHOOK_TYPES } from '#constants/subscriptions.js';
import Subscription from '#models/mercadoPago/subscription.js';
import { obtainDataFromMPAuthorizedPayment } from '#interactors/mercadoPago/authorizedPayments.js';
import { validateEntity } from '#validations/entities.js';
import { getChangePlanValidations, getSubExistenceValidation } from '#validations/subscriptions.js';
import { obtainDataFromMPPayment } from '#interactors/mercadoPago/payments.js';
import Workspace from '#models/workspaces.js';
import { mapPlanResponse } from '#mappers/mercadoPago/preapprovalPlan.js';
import { getPreapprovalPlan, getSubscriptionPlanId } from '#services/mercadopago.js';

export const createSubscription = ({ user, body }, res) =>
  composePromises([
    () => createAndUpdateSubscription({ user, body }),
    () =>
      endRequest({
        response: {
          message: 'Subscription created successfully'
        },
        code: 201,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error creating subscription',
      internalCode: '1147'
    })
  );

export const changePaymentMethod = ({ user, body }, res) =>
  composePromises([
    () => Workspace.findById(user.workspace),
    workspace => Subscription.findById(workspace.subscription),
    subscription => validateEntity(subscription, [getSubExistenceValidation(user.mercadoPagoSubscription)]),
    subscription => updatePaymentMethod(subscription, body),
    subscription => Workspace.findByIdAndUpdate(user.workspace, { subscriptionStatus: subscription.status }),
    () =>
      endRequest({
        response: {
          message: 'Payment method changed successfully'
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error changing payment method',
      internalCode: '1152'
    })
  );

export const changeSubscriptionPlan = ({ user, body }, res) =>
  composePromises([
    () => Workspace.findById(user.workspace),
    workspace => Subscription.findById(workspace.subscription),
    subscription =>
      validateEntity(subscription, getChangePlanValidations(user.mercadoPagoSubscription, body)),
    subscription => cancelAndCreateNewSubscription({ user, subscription, body }),
    () =>
      endRequest({
        response: {
          message: 'Subscription plan changed successfully'
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error changing subscription plan',
      internalCode: '1170'
    })
  );
export const cancelSubscription = ({ user, body: { cancelReason } }, res) =>
  composePromises([
    () => Workspace.findById(user.workspace),
    workspace => cancelSubscriptionOfUser({ user, cancelReason, workspace }),
    () =>
      endRequest({
        response: {
          message: 'Subscription cancelled'
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'Error cancelling subscription',
      internalCode: '1148'
    })
  );

const ACTION_BY_TYPE = {
  [MP_WEBHOOK_TYPES.SUBSCRIPTION_AUTHORIZED_PAYMENT]: obtainDataFromMPAuthorizedPayment,
  [MP_WEBHOOK_TYPES.PAYMENT]: obtainDataFromMPPayment,
  [MP_WEBHOOK_TYPES.SUBSCRIPTION_PREAPPROVAL]: id => obtainDataFromMPSubscription({ mercadoPagoId: id })
};

export const mpWebhook = (req, res) =>
  composePromises([
    () => Promise.resolve(ACTION_BY_TYPE[req.body.type]?.(req.body.data.id)),
    () => logger.info('MERCADO PAGO WEBHOOK') || logger.info({ body: req.body, query: req.query }),
    () =>
      endRequest({
        response: {
          message: `Mercado Pago webhook received successfully | type: ${req.body.type}`
        },
        code: 200,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: `Error processing Mercado Pago webhook | type: ${req.body.type}`,
      internalCode: '1146'
    })
  );

export const getSubscriptionPlan = ({ query: { period, planType } }, res) =>
  composePromises([
    () => getPreapprovalPlan(getSubscriptionPlanId({ period, planType })),
    response =>
      endRequest({
        response: {
          plan: mapPlanResponse(response)
        },
        code: 200,
        res
      })
  ])();
