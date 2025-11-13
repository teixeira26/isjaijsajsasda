import {
  CANCEL_REASON_TYPES,
  PLAN_MAX_IMPORTS,
  SUBSCRIPTIONS_UPDATE_LIMIT,
  SUBSCRIPTION_STATES
} from '#constants/subscriptions.js';
import User from '#models/users.js';
import Subscription from '#models/mercadoPago/subscription.js';
import RequestError from '#errors/request.js';
import { composePromises, parallelSettledTasksWithLimit } from '#utils/promises.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { findOneEntityAndUpdate } from '#utils/mongoose.js';
import { withTransactionAndResult } from '#helpers/mongo.js';
import {
  mapNewSubscription,
  mapSubCreationResponse,
  mapSubUpdateResponse
} from '#mappers/mercadoPago/subscriptions.js';
import { validateEntity } from '#validations/entities.js';
import { getSubExistenceValidation } from '#validations/subscriptions.js';
import Workspace from '#models/workspaces.js';
import {
  cancelMPSubscription,
  changeMPSubscriptionStatus,
  createMPSubcription,
  getMPSubscription,
  updateMPSubscription
} from '#services/mercadopago.js';

// eslint-disable-next-line id-length
export const updateUserAndWorkspaceMPSubscriptionId = ({ user, preapprovalResponse, subscription }) =>
  composePromises([
    () =>
      findEntityByIdAndUpdate(subscription, mapSubCreationResponse(preapprovalResponse), Subscription, true),
    sub =>
      user &&
      findEntityByIdAndUpdate(user, { mercadoPagoSubscription: sub.id, onFreeTrial: false }, User).then(
        () => sub
      ),
    sub =>
      user?.workspace &&
      Workspace.findByIdAndUpdate(user.workspace, {
        subscription: sub.id,
        subscriptionStatus: sub.status,
        maxCases: PLAN_MAX_IMPORTS[sub.plan]
      })
  ])();

export const createAndUpdateSubscription = ({ user, body }) =>
  composePromises([
    () => Subscription.create(mapNewSubscription({ user, planType: body.planType, period: body.period })),
    subscription => createMPSubcription(body, subscription).then(response => [response, subscription]),
    ([preapprovalResponse, subscription]) =>
      updateUserAndWorkspaceMPSubscriptionId({ user, preapprovalResponse, subscription })
  ])();

export const updateSubscriptionFromResponse = ({ mercadoPagoId, subscription, preapprovalResponse }) =>
  composePromises([
    () =>
      withTransactionAndResult(session =>
        findOneEntityAndUpdate(
          Subscription,
          { mercadoPagoId },
          mapSubUpdateResponse(preapprovalResponse, subscription),
          session
        )
      ),
    sub => Workspace.findByIdAndUpdate(sub.workspace, { subscriptionStatus: sub.status })
  ])();

export const obtainDataFromMPSubscription = ({ subscription, mercadoPagoId }) =>
  composePromises([
    () => getMPSubscription(mercadoPagoId),
    preapprovalResponse =>
      updateSubscriptionFromResponse({ mercadoPagoId, subscription, preapprovalResponse })
  ])();

const cancelSubscription = ({ subscription, cancelReason }) =>
  composePromises([
    () => cancelMPSubscription(subscription.mercadoPagoId),
    () =>
      findEntityByIdAndUpdate(
        subscription,
        { cancelReason, status: SUBSCRIPTION_STATES.CANCELLED },
        Subscription
      )
  ])();

// eslint-disable-next-line id-length
const changeToCancelledUserAndWorkspace = ({ user, workspace, subscription }) =>
  composePromises([
    () =>
      findEntityByIdAndUpdate(user, { freeTrialEndDate: subscription.nextPaymentDate }, User).then(
        () => subscription
      ),
    () =>
      findEntityByIdAndUpdate(
        workspace,
        { subscriptionStatus: SUBSCRIPTION_STATES.CANCELLED, freeTrialEndDate: subscription.nextPaymentDate },
        Workspace
      )
  ])();

export const cancelSubscriptionOfUser = ({ user, cancelReason, workspace }) =>
  composePromises([
    () => Subscription.findOne({ _id: workspace.subscription }),
    subscription => validateEntity(subscription, [getSubExistenceValidation(workspace.subscription)]),
    subscription => cancelSubscription({ subscription, cancelReason }),
    subscription => changeToCancelledUserAndWorkspace({ user, workspace, subscription })
  ])();

export const authorizeSubscription = id =>
  composePromises([
    () => Subscription.findById(id),
    subscription => validateEntity(subscription, [getSubExistenceValidation(id)]),
    subscription =>
      changeMPSubscriptionStatus(subscription, SUBSCRIPTION_STATES.AUTHORIZED).then(response => [
        subscription,
        response
      ]),
    ([subscription, preapprovalResponse]) =>
      findEntityByIdAndUpdate(subscription, mapSubUpdateResponse(preapprovalResponse), Subscription)
  ])();

const pauseSubscriptionIfNecessary = subscription =>
  composePromises([
    () => Promise.resolve(),
    () =>
      subscription.status === SUBSCRIPTION_STATES.PAUSED &&
      changeMPSubscriptionStatus(subscription, SUBSCRIPTION_STATES.PAUSED),
    () =>
      Promise.reject(
        new RequestError({ message: 'Payment method is the same', code: 400, internalCode: '1065' })
      )
  ])();

export const validateDifferentPaymentMethod = ({ preapprovalResponse, subscription }) =>
  subscription.cardId === parseInt(preapprovalResponse.card_id)
    ? pauseSubscriptionIfNecessary(subscription)
    : Promise.resolve(preapprovalResponse);

export const updatePaymentMethod = (subscription, body) =>
  composePromises([
    () => updateMPSubscription(body, subscription),
    preapprovalResponse => validateDifferentPaymentMethod({ preapprovalResponse, subscription }),
    preapprovalResponse =>
      findEntityByIdAndUpdate(subscription, mapSubUpdateResponse(preapprovalResponse), Subscription, true)
  ])();

export const cancelAndCreateNewSubscription = ({ user, subscription: prevSubscription, body }) =>
  composePromises([
    () => createAndUpdateSubscription({ user, body }),
    () =>
      cancelSubscription({
        subscription: prevSubscription,
        cancelReason: { type: CANCEL_REASON_TYPES.CHANGE_PLAN }
      })
  ])();

export const updateSubscriptions = () =>
  Subscription.find({ mercadoPagoId: { $ne: null }, status: { $ne: SUBSCRIPTION_STATES.CANCELLED } }).then(
    subscriptions =>
      parallelSettledTasksWithLimit(
        subscriptions.map(
          subscription => () =>
            obtainDataFromMPSubscription({ subscription, mercadoPagoId: subscription.mercadoPagoId })
        ),
        SUBSCRIPTIONS_UPDATE_LIMIT,
        'updateSubscriptions'
      )
  );
