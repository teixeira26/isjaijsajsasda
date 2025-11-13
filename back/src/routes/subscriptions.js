import {
  cancelSubscription,
  changePaymentMethod,
  changeSubscriptionPlan,
  createSubscription,
  getSubscriptionPlan,
  mpWebhook
} from '#controllers/subscriptions.js';
import { authenticateUser as authenticate, isOwner } from '#middlewares/auth.js';
import hasWorkspace from '#middlewares/hasWorkspace.js';
import { validateSchemaAndFail } from '#middlewares/params.js';
import { cancelReasonSchema, planIdSchema, subscriptionsSchema } from '#schemas/index.js';

const createSubscriptionsRoutes = app => {
  app.get(
    '/subscriptionPlan',
    [authenticate, hasWorkspace, validateSchemaAndFail(planIdSchema)],
    getSubscriptionPlan
  );
  app.post(
    '/subscriptions',
    [authenticate, hasWorkspace, isOwner, validateSchemaAndFail(subscriptionsSchema)],
    createSubscription
  );
  app.post('/subscriptions/paymentMethod', [authenticate, hasWorkspace, isOwner], changePaymentMethod);
  app.post(
    '/subscriptions/cancel',
    [authenticate, hasWorkspace, isOwner, validateSchemaAndFail(cancelReasonSchema)],
    cancelSubscription
  );
  app.post(
    '/subscriptions/changePlan',
    [authenticate, hasWorkspace, isOwner, validateSchemaAndFail(subscriptionsSchema)],
    changeSubscriptionPlan
  );
  app.post('/api/mercado_pago', [], mpWebhook);
};

export default createSubscriptionsRoutes;
