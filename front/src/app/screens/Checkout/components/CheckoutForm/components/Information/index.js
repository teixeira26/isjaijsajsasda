import { useSelector } from 'react-redux';
import { number } from 'prop-types';

import { ReactComponent as Logo } from '#assets/logo.svg';
import { useCheckoutQuery } from '#screens/Checkout/hooks';
import LoadingWrapper from '#components/LoadingWrapper';

import styles from './styles.module.scss';
import { getFields } from './utils';

function Information({ price }) {
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const { planType, planVariant, isChangingPaymentMethod } = useCheckoutQuery();

  const fields = getFields({
    price,
    planType,
    planVariant,
    isChangingPaymentMethod,
    workspace: currentWorkspace || { mercadoPagoSubscription: {} }
  });

  return (
    <div className={styles.container}>
      <LoadingWrapper loading={!price}>
        <Logo className={styles.logo} />
        {fields.map(({ label, value }) => (
          <div key={label} className={styles.fieldContainer}>
            <span className={styles.label}>{label}</span>
            <span className={styles.value}>{value}</span>
          </div>
        ))}
      </LoadingWrapper>
    </div>
  );
}

Information.propTypes = {
  price: number
};

export default Information;
