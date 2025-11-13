import { func, node, string } from 'prop-types';
import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';

import LoadingWrapper from '#components/LoadingWrapper';
import FormWrapper from '#components/FormWrapper';

import { useOnboardingForm } from './hooks';
import styles from './styles.module.scss';

function OnboardingForm({
  goToStep,
  currentStep,
  firstStep,
  getButtons,
  getLoadingFromState,
  onboardingComponentsPerStep,
  mapFormValues,
  upperFormChild: UpperFormChild,
  defaultValuesMapper,
  nextStep
}) {
  const { currentUserLoading, getComponents, getDefaultValues, onSubmit } = useOnboardingForm({
    currentStep,
    moveToStep: goToStep,
    onboardingComponentsPerStep,
    firstStep,
    mapFormValues,
    defaultValuesMapper,
    nextStep
  });
  const updateValueLoading = useSelector(getLoadingFromState);
  const buttons = useMemo(() => getButtons(updateValueLoading, nextStep(currentStep)), [updateValueLoading]);

  return (
    <LoadingWrapper loading={currentUserLoading}>
      {!!UpperFormChild && <UpperFormChild goToStep={goToStep} currentStep={currentStep} />}
      <FormWrapper
        containerClassName={styles.container}
        currentStep={currentStep}
        goToStep={goToStep}
        formContainerClassName={styles.formContainer}
        onSubmit={onSubmit}
        getComponents={getComponents}
        getDefaultValues={getDefaultValues}
        buttonsContainerClassName={styles.buttonsContainer}
        getButtons={() => buttons}
      />
    </LoadingWrapper>
  );
}

OnboardingForm.propTypes = {
  currentStep: string,
  defaultValuesMapper: func,
  firstStep: string,
  getButtons: func,
  getLoadingFromState: func,
  goToStep: func,
  mapFormValues: func,
  nextStep: func,
  onboardingComponentsPerStep: func,
  upperFormChild: node
};

export default OnboardingForm;
