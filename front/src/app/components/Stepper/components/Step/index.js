import React from 'react';
import { string, int, shape, bool } from 'prop-types';
import cn from 'classnames';

import { isSelected } from '../../utils';

import Button from '#components/Button';

import styles from './styles.module.scss';

const Step = ({ step, title, selectedStep, number, showOnlyStepNumber, stepperActions }) => {
  const selected = isSelected(number, selectedStep);
  const action = stepperActions?.[step];

  const handleAction = () => !!action && action();

  return (
    <div className={styles.container}>
      <Button
        type="button"
        onClick={handleAction}
        className={cn(styles.titleContainer, { [styles.notClickable]: !action })}>
        <span className={styles.stepText}>{showOnlyStepNumber ? number + 1 : title}</span>
      </Button>
      <div className={cn({ [styles.bottomDivider]: !selected, [styles.selectedBottomDivider]: selected })} />
    </div>
  );
};

Step.propTypes = {
  number: int,
  selectedStep: int,
  showOnlyStepNumber: bool,
  step: string,
  stepperActions: shape,
  title: string
};

export default Step;
