import React from 'react';
import { bool, func, node, string } from 'prop-types';

import StepWrapper from '#components/StepperWrapper';
import OnboardingWrapper from '#components/OnboardingWrapper';
import { getParam, useQuery } from '#utils/query';

import IllustrationContent from './components/IllustrationContent';
import styles from './styles.module.scss';
import OnboardingForm from './components/OnboardingForm';
import { useOnboardingStepper } from './hooks';

function OnboardingStepper({
  firstStep,
  steps,
  resource,
  getButtons,
  getLoadingFromState,
  onboardingComponentsPerStep,
  mapFormValues,
  showOnlyStepNumber,
  defaultValuesMapper,
  nextStep,
  getPreviousStep,
  upperFormChild
}) {
  const query = useQuery();
  const step = getParam(query, 'step');
  const { stepperActions, goToStep, currentStep } = useOnboardingStepper(step, firstStep, steps);

  return (
    <OnboardingWrapper
      IllustrationContent={IllustrationContent}
      illustrationProps={{
        currentStep,
        resource,
        previousStep: getPreviousStep(currentStep),
        goToStep,
        firstStep
      }}
      illustrationContainerClassName={styles.illustration}
      withDefaultDisplay={false}
      contentContainerClassName={styles.contentContainer}>
      <StepWrapper
        stepperContainerClassName={styles.stepper}
        steps={steps}
        stepperActions={stepperActions}
        showOnlyStepNumber={showOnlyStepNumber}
        selectedStep={currentStep}>
        <OnboardingForm
          goToStep={goToStep}
          currentStep={currentStep}
          getButtons={getButtons}
          firstStep={firstStep}
          getLoadingFromState={getLoadingFromState}
          upperFormChild={upperFormChild}
          onboardingComponentsPerStep={onboardingComponentsPerStep}
          mapFormValues={mapFormValues}
          defaultValuesMapper={defaultValuesMapper}
          nextStep={nextStep}
        />
      </StepWrapper>
    </OnboardingWrapper>
  );
}

OnboardingStepper.propTypes = {
  defaultValuesMapper: func,
  firstStep: string,
  getButtons: func,
  getLoadingFromState: func,
  getPreviousStep: func,
  mapFormValues: func,
  nextStep: func,
  onboardingComponentsPerStep: func,
  resource: string,
  showOnlyStepNumber: bool,
  steps: string,
  upperFormChild: node
};

export default OnboardingStepper;
