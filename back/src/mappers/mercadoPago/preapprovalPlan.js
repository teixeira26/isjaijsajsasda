export const mapPlanResponse = ({ reason, auto_recurring }) => ({
  name: reason,
  amountInfo: auto_recurring
});
