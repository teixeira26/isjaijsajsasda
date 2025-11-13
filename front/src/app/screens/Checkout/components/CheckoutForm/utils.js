import i18next from 'i18next';

import { MP_CHECKOUT_STYLES } from './constants';

export const renderCardPaymentBrick = async ({ bricksBuilder, amount, onSubmit, currentUser }) => {
  const settings = {
    initialization: {
      amount,
      payer: {
        email: currentUser?.email
      }
    },
    customization: {
      visual: {
        texts: {
          formSubmit: i18next.t('CheckoutForm:confirm')
        },
        style: {
          theme: 'default',
          customVariables: {
            textPrimaryColor: MP_CHECKOUT_STYLES.TEXT_PRIMARY_COLOR,
            outlinePrimaryColor: MP_CHECKOUT_STYLES.OUTLINE_PRIMARY_COLOR,
            baseColor: MP_CHECKOUT_STYLES.BASE_COLOR,
            baseColorSecondVariant: MP_CHECKOUT_STYLES.BASE_COLOR_SECOND_VARIANT,
            formPadding: MP_CHECKOUT_STYLES.FORM_PADDING,
            buttonPadding: MP_CHECKOUT_STYLES.BUTTON_PADDING
          }
        }
      },
      paymentMethods: {
        minInstallments: 1,
        maxInstallments: 1
      }
    },
    callbacks: {
      // eslint-disable-next-line no-empty-function
      onReady: () => {},
      onSubmit,
      onError: error => {
        // eslint-disable-next-line no-console
        console.error(error);
      }
    }
  };
  window.cardPaymentBrickController = await bricksBuilder.create(
    'cardPayment',
    'cardPaymentBrick_container',
    settings
  );
};
