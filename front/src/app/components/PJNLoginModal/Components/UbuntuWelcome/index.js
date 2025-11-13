import { func } from 'prop-types';
import i18next from 'i18next';
import { useMemo } from 'react';
import { Trans } from 'react-i18next';
import cn from 'classnames';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';

import Stepper from '#components/Stepper';
import { TYPE } from '#components/Stepper/constants';
import StyledButton from '#components/StyledButton';

import { useUbuntuWelcome } from './hooks';
import { getWelcomeButtons } from './utils';
import { STEPS, STEP_COMPONENTS } from './constants';

function UbuntuWelcome({ onContinue }) {
  const { currentStep, isLastStep, isFirstStep, goToNextStep, goToPreviousStep } = useUbuntuWelcome();

  const buttons = useMemo(
    () => getWelcomeButtons({ isFirstStep, isLastStep, goToNextStep, goToPreviousStep, onContinue }),
    [currentStep]
  );

  const { title, descriptionI18nKey } = useMemo(() => STEP_COMPONENTS[currentStep] || {}, [currentStep]);

  return (
    <div className="flex flex-col items-center px-8 pb-8 pt-11">
      <h2 className="bold mb-4 text-center font-barlow text-2xl text-primary-300">{title}</h2>
      <p className="mb-6 text-center text-base font-normal">
        <Trans i18n={i18next} i18nKey={descriptionI18nKey} components={{ strong: <strong />, br: <br /> }} />
      </p>
      {Object.values(STEP_COMPONENTS).map(({ title: key, image, placeholder }) => (
        <div key={key} className={cn({ hidden: key !== title })}>
          <LazyLoadImage
            key={key}
            src={image}
            data-src={placeholder}
            placeholderSrc={placeholder}
            effect="blur"
            className="mb-4 h-75 w-124"
          />
        </div>
      ))}
      <Stepper
        className="mb-12 flex flex-row gap-4"
        selectedStep={currentStep}
        steps={STEPS}
        type={TYPE.WELCOME_STEP}
      />
      <div className="flex flex-row gap-4">
        {buttons.map(({ label, onClick, hide, intent }) => (
          <StyledButton
            className={cn('!w-60', { invisible: hide })}
            key={label}
            onClick={onClick}
            intent={intent}>
            {label}
          </StyledButton>
        ))}
      </div>
    </div>
  );
}

UbuntuWelcome.propTypes = {
  onContinue: func
};

export default UbuntuWelcome;
