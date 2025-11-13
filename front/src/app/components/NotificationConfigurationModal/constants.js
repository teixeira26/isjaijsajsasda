import i18next from 'i18next';

import FormCheckboxGroup from '#components/FormChecboxGroup';
import { ACTIONS_NOTIFICATIONS_OPTIONS } from '#constants/SelectOptions/ActionsNotifications';

import CardsNotification from './components/CardsNotifications';

export const BUTTONS_IDS = {
  SAVE: 'save',
  CANCEL: 'cancel'
};

export const CONFIGURATIONS_IDS = {
  CARDS_NOTIFICATIONS: 'cardsNotifications',
  ACTIONS_NOTIFICATIONS: 'actionsNotifications',
  NOTES_NOTIFICATIONS: 'leaveNoteNotificationIsActive'
};

export const CONFIGURATIONS_TYPES = {
  PARTICULAR: 'particular',
  GENERAL: 'general',
  GENERAL_FAVORITE: 'generalFavorite'
};

const CARD_STYLE = {
  containerClassName: 'p-3',
  disabledClassName: '!cursor-not-allowed !bg-neutral-300'
};

export const getConfigurations = (particularNotificationConfig, generalNotificationConfig) => [
  {
    id: CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS,
    name: 'cardNotificationIsActive',
    mainTitle: i18next.t(`ConfigurationsMainTitles:${CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS}`),
    InputComponent: CardsNotification,
    title: i18next.t(`NotificationDescription:${CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS}`),
    ...CARD_STYLE
  },
  {
    id: CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS,
    name: 'actionNotificationsStatesToNotify',
    mainTitle: i18next.t(`ConfigurationsMainTitles:${CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS}`),
    InputComponent: FormCheckboxGroup,
    rightTooltip: true,
    options: ACTIONS_NOTIFICATIONS_OPTIONS,
    containerClassName: 'flex flex-col p-3 justify-between gap-5',
    disabledClassName: '!border-0 bg-neutral-300',
    disabledLabelClassName: 'text-neutral-300',
    tooltipClassName: '!left-[180px]',
    defaultValue:
      particularNotificationConfig?.actionNotificationsStatesToNotify ||
      generalNotificationConfig?.actionNotificationsStatesToNotify
  },
  {
    id: CONFIGURATIONS_IDS.NOTES_NOTIFICATIONS,
    name: 'leaveNoteNotificationIsActive',
    mainTitle: i18next.t(`ConfigurationsMainTitles:${CONFIGURATIONS_IDS.NOTES_NOTIFICATIONS}`),
    InputComponent: CardsNotification,
    title: i18next.t(`NotificationDescription:${CONFIGURATIONS_IDS.NOTES_NOTIFICATIONS}`),
    ...CARD_STYLE
  }
];
