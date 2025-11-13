import { int } from 'prop-types';
import cn from 'classnames';

import { isSelected } from '../../utils';

function WelcomeStep({ number, selectedStep }) {
  const selected = isSelected(number, selectedStep);

  return <div className={cn('h-2 w-2 rounded-full bg-neutral-300', { '!bg-primary-300': selected })} />;
}

WelcomeStep.propTypes = {
  number: int,
  selectedStep: int
};

export default WelcomeStep;
