import i18next from 'i18next';

import { BUTTON_INTENTS, BUTTON_SIZES } from '../StyledButton/constants';

import { BUTTONS_IDS, CONFIGURATIONS_TYPES } from './constants';

const I18N_RESOURCE = 'Buttons';

export const getButtons = ({ onCancel = () => null, onSave = () => null, loading }) => [
  {
    id: BUTTONS_IDS.CANCEL,
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    size: BUTTON_SIZES.SMALL,
    buttonChildren: i18next.t(`${I18N_RESOURCE}:${BUTTONS_IDS.CANCEL}`),
    onClick: onCancel,
    type: 'button'
  },
  {
    id: BUTTONS_IDS.SAVE,
    stylized: true,
    size: BUTTON_SIZES.SMALL,
    buttonChildren: i18next.t(`${I18N_RESOURCE}:${BUTTONS_IDS.SAVE}`),
    onClick: onSave,
    type: 'submit',
    loading
  }
];

export const getGeneralConfigStatus = isActive =>
  i18next.t(`NotificationConfigurationModal:${isActive ? 'generalConfigOn' : 'generalConfigOff'}`);

export const getGeneralConfigLabel = isFavorite =>
  isFavorite ? CONFIGURATIONS_TYPES.GENERAL_FAVORITE : CONFIGURATIONS_TYPES.GENERAL;
