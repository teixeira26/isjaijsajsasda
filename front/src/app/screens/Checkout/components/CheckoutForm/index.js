import { func } from 'prop-types';

import BackButton from '#components/BackButton';

import styles from './styles.module.scss';
import { useCheckout } from './hooks';
import Information from './components/Information';

function CheckoutForm({ onSubmit, setCheckoutState }) {
  const { price } = useCheckout({ onSubmit, setCheckoutState });

  return (
    <div className={styles.container}>
      <BackButton />
      <div className={styles.dataContainer}>
        <Information price={price} />
        <div className={styles.formContainer}>
          <div id="cardPaymentBrick_container" />
        </div>
      </div>
    </div>
  );
}

CheckoutForm.propTypes = {
  setCheckoutState: func,
  onSubmit: func
};

export default CheckoutForm;
