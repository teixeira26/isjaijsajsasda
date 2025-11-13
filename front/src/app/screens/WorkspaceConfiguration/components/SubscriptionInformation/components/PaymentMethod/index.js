import i18next from 'i18next';
import { shape, string } from 'prop-types';
import { useDispatch } from 'react-redux';
import { push } from 'connected-react-router';

import { ReactComponent as DefaultCardLogo } from '#assets/cardLogos/default.svg';
import { ROUTES } from '#constants/routes';
import Button from '#components/Button';

import { PAYMENT_METHODS_ICONS } from './constants';

function PaymentMethod({ workspace }) {
  const dispatch = useDispatch();
  const { paymentMethodId, cardLastFourDigits = 'XXXX' } = workspace?.mercadoPagoSubscription;

  const onClick = () =>
    dispatch(
      push(
        ROUTES.CHECKOUT.path.concat(
          `?plan=${workspace?.mercadoPagoSubscription?.period}-${workspace?.mercadoPagoSubscription?.plan}&changePaymentMethod=true`
        )
      )
    );

  const CardLogo = PAYMENT_METHODS_ICONS[paymentMethodId] || DefaultCardLogo;

  return (
    paymentMethodId && (
      <div className="mb-7 flex flex-row items-center gap-2">
        <CardLogo className="h-7 w-7" />
        <span className="text-sm font-normal leading-5">
          {i18next.t('PaymentMethod:cardEndingWith', {
            card: i18next.t(`PaymentMethod:${paymentMethodId}`),
            cardLastFourDigits
          })}
        </span>
        <Button
          onClick={onClick}
          className="ml-2 cursor-pointer text-sm font-bold leading-5 text-primary-300 no-underline hover:underline">
          {i18next.t('Profile:changePaymentMethod')}
        </Button>
      </div>
    )
  );
}

PaymentMethod.propTypes = {
  workspace: shape({
    mercadoPagoSubscription: shape({
      mercadoPagoId: string
    })
  })
};

export default PaymentMethod;
