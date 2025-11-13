import i18next from 'i18next';

import StyledButton from '#components/StyledButton';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';

export const getButtons = ({
  onClose,
  primaryAction,
  primaryText,
  secondaryText,
  secondaryAction,
  loading
}) => [
  {
    key: 'close',
    Component: StyledButton,
    intent: BUTTON_INTENTS.SECONDARY,
    type: 'button',
    className: '!w-full',
    onClick: secondaryAction || onClose,
    children: secondaryText || i18next.t('PJNDeleteFileModal:cancel')
  },
  {
    key: 'submit',
    type: 'submit',
    Component: StyledButton,
    className: '!w-full',
    onClick: primaryAction,
    loading,
    children: primaryText
  }
];
