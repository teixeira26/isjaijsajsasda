import { func, string } from 'prop-types';

import { ReactComponent as ReturnIcon } from '#assets/return-icon.svg';
import Button from '#components/Button';

import styles from './styles.module.scss';

function ReturnButton({ goToStep, previousStep }) {
  return (
    <Button onClick={goToStep(previousStep)}>
      <ReturnIcon className={styles.returnIcon} />
    </Button>
  );
}

ReturnButton.propTypes = {
  goToStep: func,
  previousStep: string
};

export default ReturnButton;
