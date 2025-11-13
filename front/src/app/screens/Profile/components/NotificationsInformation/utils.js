import i18next from 'i18next';

import AuthActions from '#redux/Auth/actions';
import { CONFIGURATIONS_IDS } from '#components/NotificationConfigurationModal/constants';
import { CARDS_OPTIONS_IDS } from '#constants/SelectOptions/CardsNotifications';
import { ACTIONS_NOTIFICATIONS_CATEGORIES } from '#components/NotificationsConfiguration/constants';

import NotificationsToggle from './components/NotificationsToggle';
import NotificationsProceedings from './components/NotificationsProceedings';
import { mapNotification } from './mappers';

const updateUser = (dispatch, type, value) =>
  dispatch(AuthActions.updateUser({ user: mapNotification(type, value), shouldRedirect: false }));

export const getConfigurationsComponents = dispatch => [
  {
    id: CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS,
    label: i18next.t('Profile:id'),
    Component: NotificationsToggle,
    name: CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS,
    onCardConfiguration: isActive =>
      isActive ? CARDS_OPTIONS_IDS.NOTIFY_ALL_CARDS : CARDS_OPTIONS_IDS.NO_NOTIFY,
    onChange: value => updateUser(dispatch, CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS, value)
  },
  {
    id: CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS,
    label: i18next.t('Profile:proceedings'),
    Component: NotificationsProceedings,
    name: CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS,
    categoryName: ACTIONS_NOTIFICATIONS_CATEGORIES.ALL_FILES,
    onChange: formProps => updateUser(dispatch, CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS, formProps)
  },
  {
    id: CONFIGURATIONS_IDS.NOTES_NOTIFICATIONS,
    label: i18next.t('Profile:notes'),
    Component: NotificationsToggle,
    name: CONFIGURATIONS_IDS.NOTES_NOTIFICATIONS,
    onCardConfiguration: isActive => !!isActive,
    onChange: value => updateUser(dispatch, CONFIGURATIONS_IDS.NOTES_NOTIFICATIONS, value)
  }
];
