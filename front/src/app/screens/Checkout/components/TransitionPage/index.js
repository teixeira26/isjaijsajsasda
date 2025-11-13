import { func, string } from 'prop-types';

import { useCheckoutQuery } from '../../hooks';

import Button from '#components/Button';

import styles from './styles.module.scss';
import { getTransitionProps } from './utils';

function TransitionPage({ state, toggleSubmitted }) {
  const { isChangingPaymentMethod } = useCheckoutQuery();
  const { Picture, title, subtitle, linkText } = getTransitionProps({ state, isChangingPaymentMethod }) || {};

  return (
    <div className={styles.container}>
      <Picture className={styles.picture} />
      <h4 className={styles.titleText}>{title}</h4>
      <span className={styles.subtitleText}>{subtitle}</span>
      {linkText && (
        <Button className={styles.linkText} onClick={toggleSubmitted}>
          {linkText}
        </Button>
      )}
    </div>
  );
}

TransitionPage.propTypes = {
  state: string,
  toggleSubmitted: func
};

export default TransitionPage;
