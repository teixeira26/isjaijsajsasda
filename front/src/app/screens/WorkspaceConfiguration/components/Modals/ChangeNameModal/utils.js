import i18next from 'i18next';

import StyledButton from '#components/StyledButton';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';

export const getButtons = (onClose, loading) => () =>
  [
    {
      key: 'close',
      Component: StyledButton,
      intent: BUTTON_INTENTS.SECONDARY,
      type: 'button',
      className: '!w-full',
      onClick: onClose,
      children: i18next.t('WorkspaceConfiguration:cancel')
    },
    {
      key: 'submit',
      type: 'submit',
      Component: StyledButton,
      className: '!w-full',
      loading,
      children: i18next.t('WorkspaceConfiguration:save')
    }
  ];
