import React from 'react';
import { int, string } from 'prop-types';
import cn from 'classnames';

import { isSelected } from '../../utils';
import Divider from '../Divider';

import styles from './styles.module.scss';

const Step = ({ number, selectedStep, title }) => {
  const selected = isSelected(number, selectedStep);
  const done = selectedStep > number;

  return (
    <div className={styles.container}>
      <Divider
        className={cn(styles.divider, {
          [styles.dividerActive]: selected,
          [styles.dividerCompleted]: done
        })}
      />
      <div className={styles.innerContainer}>
        <span
          className={cn(styles.decoration, {
            [styles.decorationActive]: selected,
            [styles.decorationCompleted]: done
          })}
        />
        <p
          className={cn(styles.label, {
            [styles.labelActive]: selected,
            [styles.labelCompleted]: done
          })}>
          {title}
        </p>
      </div>
    </div>
  );
};

Step.propTypes = {
  number: int,
  selectedStep: int,
  title: string
};

export default Step;
