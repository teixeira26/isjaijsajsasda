import { useStepper } from '#hooks/useStepper';

export const useStepperWrapper = ({ steps, ...options }) => {
  const { currentStep, changeToStep, reset, stepperActions } = useStepper({ steps, ...options });

  const getStepId = index => steps[index]?.id || steps[index];

  const getStepNumber = stepId => steps.findIndex(step => step.id === stepId || step === stepId);

  const isLastStep = () => getStepNumber(currentStep) === steps.length - 1;

  const isFirstStep = () => getStepNumber(currentStep) === 0;

  const getStepByCondition = (condition, getNumber) =>
    condition ? currentStep : getStepId(getNumber(getStepNumber(currentStep)));

  const getNextStep = () => getStepByCondition(isLastStep(), stepNumber => stepNumber + 1);

  const getPreviousStep = () => getStepByCondition(isFirstStep(), stepNumber => stepNumber - 1);

  const goToNextStep = changeToStep(getNextStep());

  const goToNextStepAction = stepperActions[getNextStep()];

  const goToPreviousStep = changeToStep(getPreviousStep());

  const goToPreviousStepAction = stepperActions[getPreviousStep()];

  return {
    currentStep,
    stepperActions,
    changeToStep,
    reset,
    getNextStep,
    getPreviousStep,
    goToNextStep,
    goToPreviousStep,
    getStepId,
    isLastStep,
    isFirstStep,
    goToNextStepAction,
    goToPreviousStepAction
  };
};
