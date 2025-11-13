import i18next from 'i18next';

import { BUTTON_INTENTS } from '#components/StyledButton/constants';

export const getButtons = ({ closeModal, onTransferRole }) => [
  {
    id: 'close',
    type: 'button',
    className: '!w-full',
    buttonChildren: i18next.t('Buttons:close'),
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    onClick: closeModal
  },
  {
    id: 'transferRole',
    type: 'button',
    className: '!w-full',
    buttonChildren: i18next.t('ChangeWorkspaceError:transferRole'),
    stylized: true,
    onClick: onTransferRole
  }
];
