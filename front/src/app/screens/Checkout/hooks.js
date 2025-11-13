import { hasQueryCondition, useQuery } from '#utils/query';

export const useCheckoutQuery = () => {
  const query = useQuery();
  const plan = query.get('plan').split('-');
  const isChangingPaymentMethod = hasQueryCondition(query, 'changePaymentMethod');
  const isChangingSubscription = hasQueryCondition(query, 'changeSubscription');
  return { planVariant: plan[0], planType: plan[1], isChangingPaymentMethod, isChangingSubscription };
};
