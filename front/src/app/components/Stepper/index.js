import React from 'react';
import { string, bool, shape } from 'prop-types';

import { stepsPropTypes } from '#propTypes/steps';
import { getSelectedIndex, getSlicedItems } from '#utils/array';

import styles from './styles.module.scss';
import { COMPONENT, TYPE } from './constants';

const Stepper = ({
  steps,
  selectedStep,
  customDisabled,
  showOnlyStepNumber,
  stepperActions,
  type = TYPE.STEP,
  className
}) => {
  const selectedStepIndex = getSelectedIndex(steps, selectedStep);
  const Component = COMPONENT[type];
  return (
    <div className={`${styles.container} ${className}`}>
      {steps.map(({ id, title }, index) => {
        const previousSteps = getSlicedItems(steps, index);
        return (
          <Component
            key={title}
            step={id}
            showOnlyStepNumber={showOnlyStepNumber}
            title={title}
            number={index}
            selectedStep={selectedStepIndex}
            previousSteps={previousSteps}
            stepperActions={stepperActions}
            customDisabled={customDisabled}
          />
        );
      })}
    </div>
  );
};
Stepper.propTypes = {
  className: string,
  customDisabled: bool,
  selectedStep: string,
  showOnlyStepNumber: bool,
  stepperActions: shape({}),
  steps: stepsPropTypes,
  type: string
};

export default Stepper;
