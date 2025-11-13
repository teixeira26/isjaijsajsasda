import { useState } from 'react';

import { useToggle } from '#hooks/useToggle';

import CheckoutForm from './components/CheckoutForm';
import styles from './styles.module.scss';
import TransitionPage from './components/TransitionPage';

function Checkout() {
  const [submitted, toggleSubmitted] = useToggle(false);
  const [checkoutState, setCheckoutState] = useState('loading');

  return (
    <div className={styles.container}>
      {submitted ? (
        <TransitionPage state={checkoutState} toggleSubmitted={toggleSubmitted} />
      ) : (
        <CheckoutForm onSubmit={toggleSubmitted} setCheckoutState={setCheckoutState} />
      )}
    </div>
  );
}

export default Checkout;
