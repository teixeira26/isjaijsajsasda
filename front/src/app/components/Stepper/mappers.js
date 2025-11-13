import { getStepConditions } from './utils';

export const mapToStepWithConditions = (step, selectedStep) => ({
  step,
  ...getStepConditions(step, selectedStep)
});
