import i18next from 'i18next';

import { BUTTON_INTENTS } from '#components/StyledButton/constants';

export const getButtons = ({ onCancel, onChangeWorkspace, acceptInvitationLoading }) => [
  {
    id: 'cancel',
    type: 'button',
    className: '!w-full',
    buttonChildren: i18next.t('Buttons:cancel'),
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    onClick: onCancel
  },
  {
    id: 'changeWorkspace',
    type: 'button',
    className: '!w-full',
    buttonChildren: i18next.t('ChangeWorkspace:changeWorkspace'),
    stylized: true,
    loading: acceptInvitationLoading,
    onClick: onChangeWorkspace
  }
];
