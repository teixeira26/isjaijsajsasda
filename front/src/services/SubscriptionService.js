import api from '#config/api';

export const createSubscription = data => api.post('/subscriptions', data);
export const cancelSubscription = data => api.post('/subscriptions/cancel', data);
export const changePaymentMethod = data => api.post('/subscriptions/paymentMethod', data);
export const changeSubscriptionPlan = data => api.post('/subscriptions/changePlan', data);
export const getSubscriptionPlan = ({ period, planType }) =>
  api.get(`/subscriptionPlan?period=${period}&planType=${planType}`);
