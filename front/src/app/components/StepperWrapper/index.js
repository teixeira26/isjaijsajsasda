import { bool, shape, string } from 'prop-types';
import React from 'react';

import Stepper from '#components/Stepper';
import { stepsPropTypes } from '#propTypes/steps';

import styles from './styles.module.scss';

function StepperWrapper({
  children,
  className,
  showOnlyStepNumber,
  steps,
  selectedStep,
  stepperActions,
  stepperContainerClassName
}) {
  return (
    <div className={`${styles.container} ${className}`}>
      <Stepper
        className={stepperContainerClassName}
        steps={steps}
        showOnlyStepNumber={showOnlyStepNumber}
        selectedStep={selectedStep}
        stepperActions={stepperActions}
      />
      {children}
    </div>
  );
}

StepperWrapper.propTypes = {
  className: string,
  selectedStep: string,
  showOnlyStepNumber: bool,
  stepperActions: shape,
  stepperContainerClassName: string,
  steps: stepsPropTypes
};

export default StepperWrapper;
