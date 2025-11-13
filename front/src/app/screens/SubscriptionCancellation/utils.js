import i18next from 'i18next';

import RadioGroupForm from '#components/RadioGroupForm';
import { requiredValidation, trueValidation } from '#utils/validations';
import MappingFormInput from '#components/MappingFormInput';
import StyledButton from '#components/StyledButton';
import ConfirmCancelCheckbox from '#components/ConfirmCancelCheckbox';

import styles from './styles.module.scss';

const getCancelReasonOptions = formProps => [
  {
    label: i18next.t('SubscriptionCancellation:highPrice'),
    value: 'highPrice'
  },
  {
    label: i18next.t('SubscriptionCancellation:foundBetterPlatform'),
    value: 'foundBetterPlatform'
  },
  {
    label: i18next.t('SubscriptionCancellation:functionsNotUseful'),
    value: 'functionsNotUseful'
  },
  {
    label: i18next.t('SubscriptionCancellation:other'),
    value: 'other',
    ComponentWhenChecked: () => (
      <MappingFormInput
        key="cancelReason.description"
        placeholder={i18next.t('SubscriptionCancellation:otherReason')}
        staticPlaceholder
        inputClassName={styles.inputContainer}
        inputTextClassName={styles.inputText}
        labelClassName={styles.hiddenLabel}
        name="cancelReason.description"
        textArea
        {...formProps}
      />
    )
  }
];

export const getCancellationFormComponents = formProps => [
  {
    key: 'cancelReason.type',
    Component: RadioGroupForm,
    formProps,
    name: 'cancelReason.type',
    validation: requiredValidation(i18next.t('SubscriptionCancellation:requiredCancelReason')),
    options: getCancelReasonOptions(formProps),
    onChange: () => formProps.setValue('cancelReason.description', '')
  },
  {
    key: 'cancelReason.confirmedCancel',
    Component: ConfirmCancelCheckbox,
    name: 'cancelReason.confirmedCancel',
    validation: trueValidation,
    containerClassName: 'mt-20',
    labelClassName: 'text-sm'
  }
];

export const getSubmitButton = loading => () =>
  [
    {
      key: 'cancelSubscription',
      Component: StyledButton,
      type: 'submit',
      className: 'mt-5 !w-72',
      loading,
      children: i18next.t('SubscriptionCancellation:cancelSubscription')
    }
  ];
