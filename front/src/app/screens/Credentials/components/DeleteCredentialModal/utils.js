import i18next from 'i18next';

import { defaultFunction } from '#utils/functions';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';

import { BUTTONS_IDS } from './constants';

export const getConfirmDeleteButtons = ({
  onCancel = defaultFunction,
  onConfirmDelete = defaultFunction
}) => [
  {
    key: BUTTONS_IDS.CANCEL,
    buttonChildren: i18next.t(`Buttons:${BUTTONS_IDS.CANCEL}`),
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    onClick: onCancel
  },
  {
    key: BUTTONS_IDS.DELETE,
    buttonChildren: i18next.t(`Buttons:${BUTTONS_IDS.DELETE}`),
    stylized: true,
    onClick: onConfirmDelete
  }
];
