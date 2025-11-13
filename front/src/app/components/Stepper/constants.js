import Step from './components/Step';
import UbuntuStep from './components/UbuntuStep';
import WelcomeStep from './components/WelcomeStep';

export const TYPE = {
  STEP: 'simpleStep',
  UBUNTU_STEP: 'ubuntuStep',
  WELCOME_STEP: 'welcomeStep'
};

export const COMPONENT = {
  [TYPE.STEP]: Step,
  [TYPE.UBUNTU_STEP]: UbuntuStep,
  [TYPE.WELCOME_STEP]: WelcomeStep
};
