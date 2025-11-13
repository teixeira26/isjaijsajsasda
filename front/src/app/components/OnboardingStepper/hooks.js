import { useSelector } from 'react-redux';

import { useStepper } from '#hooks/useStepper';
import LocalStorage from '#services/LocalStorageService';

export const useOnboardingStepper = (step, defaultFirstStep, steps) => {
  const { currentUserLoading } = useSelector(state => state.auth);

  const { currentStep, changeToStep } = useStepper({
    steps,
    firstStep: step || LocalStorage.getCurrentStep() || defaultFirstStep
  });

  return {
    currentUserLoading,
    goToStep: changeToStep,
    currentStep
  };
};
