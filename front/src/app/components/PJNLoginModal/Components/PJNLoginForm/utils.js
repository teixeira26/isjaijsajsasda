import i18next from 'i18next';
import cn from 'classnames';

import styles from '../../styles.module.scss';

import MappingFormInput from '#components/MappingFormInput';
import { cuitValidationWithMessage, requiredValidation } from '#utils/validations';
import StyledButton from '#components/StyledButton';
import PasswordInput from '#components/PasswordInput';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';

import { PJN_INPUT_IDS } from './constants';

export const getPJNFields = () => [
  {
    name: PJN_INPUT_IDS.USERNAME,
    Component: MappingFormInput,
    type: 'number',
    label: i18next.t('PJNLoginForm:cuit'),
    errorLabel: i18next.t('PJNLoginForm:withoutSpaces'),
    className: styles.usernameContainer,
    placeholder: i18next.t('PJNLoginForm:enterCUIT'),
    validation: {
      ...requiredValidation(i18next.t('PJNLoginForm:required')),
      ...cuitValidationWithMessage(i18next.t('PJNLoginForm:invalidCuit'))
    }
  },
  {
    name: PJN_INPUT_IDS.PASSWORD,
    Component: PasswordInput,
    validation: requiredValidation(i18next.t('PJNLoginForm:required'))
  }
];

export const getButtons = (loading, notWelcome, onClose) => () =>
  [
    {
      key: 'later',
      Component: StyledButton,
      intent: BUTTON_INTENTS.SECONDARY,
      type: 'button',
      className: cn('!w-full', { hidden: notWelcome }),
      onClick: onClose,
      children: i18next.t('PJNLoginForm:later')
    },
    {
      key: 'connect',
      Component: StyledButton,
      className: '!w-full',
      type: 'submit',
      loading,
      children: i18next.t('PJNLoginForm:connect')
    }
  ];

export const getFormData = ({ watch }) => ({
  username: watch(PJN_INPUT_IDS.USERNAME),
  password: watch(PJN_INPUT_IDS.PASSWORD)
});
