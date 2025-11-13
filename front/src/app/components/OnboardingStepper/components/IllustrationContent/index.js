import i18next from 'i18next';
import { Trans } from 'react-i18next';
import { func, string } from 'prop-types';
import React from 'react';
import { useSelector } from 'react-redux';
import { capitalize } from '@Zerf-dev/utils';

import { ILLUSTRATIONS } from './constants';
import styles from './styles.module.scss';
import ReturnButton from './components/ReturnButton';

function IllustrationContent({ currentStep, resource, firstStep, previousStep, goToStep }) {
  const currentUser = useSelector(state => state.auth.currentUser);
  const illustrations = ILLUSTRATIONS.map(({ id, Illustration, className }) => (
    <Illustration key={id} className={className} />
  ));

  return (
    <div className={styles.container}>
      {illustrations}
      <p className={styles.stepInfo}>
        <Trans
          i18n={i18next}
          i18nKey={`${resource}:${currentStep}Info`}
          values={{ userName: capitalize(currentUser?.name) }}
          components={{ bold: <p className={styles.name} /> }}
        />
      </p>
      {currentStep !== firstStep && <ReturnButton goToStep={goToStep} previousStep={previousStep} />}
    </div>
  );
}

IllustrationContent.propTypes = {
  currentStep: string,
  firstStep: string,
  goToStep: func,
  previousStep: string,
  resource: string
};

export default IllustrationContent;
