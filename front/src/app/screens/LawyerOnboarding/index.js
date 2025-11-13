import React from 'react';

import LoadingWrapper from '#components/LoadingWrapper';
import { ReactComponent as Logo } from '#assets/logo.svg';
import FormWrapper from '#components/FormWrapper';

import styles from './styles.module.scss';
import { getDefaultValues, getButtons } from './utils';
import { useLawyerOnboarding } from './hooks';

function LawyerOnboarding() {
  const {
    currentUserLoading,
    getWorkspaceLoading,
    loading,
    currentUser,
    goToPreviousStepAction,
    isFirstStep,
    isLastStep,
    stepComponents,
    onSubmit,
    submitText
  } = useLawyerOnboarding();
  return (
    <div className={styles.container}>
      <LoadingWrapper loading={(currentUserLoading && !isLastStep()) || getWorkspaceLoading}>
        <div className={styles.loginContainer}>
          <Logo className="h-10" />
          <FormWrapper
            onSubmit={onSubmit}
            getComponents={stepComponents}
            getDefaultValues={getDefaultValues(currentUser)}
            getButtons={getButtons({
              isFirstStep,
              isLastStep,
              goToPreviousStepAction,
              submitText,
              loading
            })}
            formContainerClassName={styles.formContainer}
            buttonsContainerClassName="flex flex-row justify-center items-center gap-4 w-full mt-5"
            shouldGetOnboardingFormValues
          />
        </div>
      </LoadingWrapper>
    </div>
  );
}

export default LawyerOnboarding;
