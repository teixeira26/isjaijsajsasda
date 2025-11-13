import { useState } from 'react';

import LocalStorage from '#services/LocalStorageService';

export const useStepper = ({ steps, firstStep, validateGoToStep }) => {
  const [currentStep, setCurrentStep] = useState(firstStep);

  const changeStepperStep = step => () => {
    if (!validateGoToStep || validateGoToStep(currentStep, step)) {
      setCurrentStep(step);
      LocalStorage.setCurrentStep(step);
    }
  };

  const changeToStep = step => () => {
    setCurrentStep(step);
    LocalStorage.setCurrentStep(step);
  };

  const stepperActions = Object.fromEntries(
    Object.values(steps).map(step => [step, changeStepperStep(step)])
  );

  const reset = () => {
    setCurrentStep(firstStep);
    LocalStorage.setCurrentStep(firstStep);
  };

  return {
    currentStep,
    stepperActions,
    changeToStep,
    reset
  };
};
