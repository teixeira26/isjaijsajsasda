import { useStepperWrapper } from '#components/StepperWrapper/hooks';

import { STEPS } from './constants';

export const useUbuntuWelcome = () => {
  const { currentStep, isLastStep, isFirstStep, goToNextStep, goToPreviousStep } = useStepperWrapper({
    steps: STEPS,
    firstStep: STEPS[0].id
  });

  return {
    currentStep,
    isLastStep,
    isFirstStep,
    goToNextStep,
    goToPreviousStep
  };
};
