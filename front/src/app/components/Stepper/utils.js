export const hasDivider = (step, steps) => step !== steps[0];

export const getStepConditions = (step, selectedStep) => ({
  isSelected: selectedStep === step,
  isDone: selectedStep >= step
});

export const isSelected = (numberOfStep, selectedStep) => numberOfStep === selectedStep;
