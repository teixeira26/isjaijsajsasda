import i18next from 'i18next';

import { BUTTON_INTENTS } from '#components/StyledButton/constants';

export const getWelcomeButtons = ({
  isFirstStep,
  isLastStep,
  goToNextStep,
  goToPreviousStep,
  onContinue
}) => [
  {
    label: i18next.t('UbuntuWelcome:previous'),
    onClick: goToPreviousStep,
    hide: isFirstStep(),
    intent: BUTTON_INTENTS.SECONDARY
  },
  {
    label: i18next.t('UbuntuWelcome:next'),
    onClick: isLastStep() ? onContinue : goToNextStep
  }
];
