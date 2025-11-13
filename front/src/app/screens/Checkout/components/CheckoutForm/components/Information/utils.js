import i18next from 'i18next';

import { SUBSCRIPTION_VARIANTS } from '#constants/subscriptions';
import { buildDateDDMMYYY } from '#utils/date';
import { MONTHS } from '#constants/dates';

const subscriptionTypeField = planType => [
  {
    label: i18next.t('Information:subscriptionType'),
    value: i18next.t(`Information:${planType}`)
  }
];

const planTypeField = planVariant => [
  { label: i18next.t('Information:planType'), value: i18next.t(`Information:${planVariant}`) }
];

const subscriptionCreationFields = (price, planType, planVariant) =>
  ({
    [SUBSCRIPTION_VARIANTS.MONTHLY]: [
      {
        label: i18next.t('Information:paymentType'),
        value: i18next.t('Information:perMonth', {
          price
        })
      },
      {
        label: i18next.t('Information:total'),
        value: i18next.t('Information:perYear', {
          price: MONTHS * price
        })
      }
    ],
    [SUBSCRIPTION_VARIANTS.ANNUAL]: [
      {
        label: i18next.t('Information:paymentType'),
        value: i18next.t('Information:onePaymentOf', {
          price
        })
      }
    ]
  }[planVariant]);

const paymentMethodChangeFields = ({
  mercadoPagoSubscription: { paymentMethodId, cardLastFourDigits = 'XXXX', nextPaymentDate }
}) => [
  {
    label: i18next.t('Information:paymentMethod'),
    value: i18next.t('PaymentMethod:cardEndingWith', {
      card: i18next.t(`PaymentMethod:${paymentMethodId}`),
      cardLastFourDigits
    })
  },
  {
    label: i18next.t('Information:nextPaymentDate'),
    value: buildDateDDMMYYY(new Date(nextPaymentDate))
  }
];

export const getFields = ({ price, planType, planVariant, isChangingPaymentMethod, workspace }) => [
  ...subscriptionTypeField(planType),
  ...planTypeField(planVariant),
  ...(isChangingPaymentMethod
    ? paymentMethodChangeFields(workspace)
    : subscriptionCreationFields(price, planType, planVariant))
];
