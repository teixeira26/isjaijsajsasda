import i18next from 'i18next';

import RadioGroupForm from '../RadioGroupForm';

import AuthActions from '#redux/Auth/actions';
import { ACTIONS_NOTIFICATIONS_OPTIONS } from '#constants/SelectOptions/ActionsNotifications';
import { OPTIONS } from '#constants/SelectOptions/CardsNotifications';

import ActionsNotifications from './components/ActionsNotifications';
import EmailsToNotify from './components/EmailsToNotify';
import { ACTIONS_NOTIFICATIONS_CATEGORIES, CONFIGURATIONS_IDS } from './constants';
import { mapUpdatedValues } from './mappers';

export const getConfigurationsComponents = dispatch => [
  {
    id: CONFIGURATIONS_IDS.NOTIFICATIONS_EMAILS,
    mainTitle: i18next.t(`ConfigurationsMainTitles:${CONFIGURATIONS_IDS.NOTIFICATIONS_EMAILS}`),
    Component: EmailsToNotify,
    title: i18next.t(`ConfigurationsSection:${CONFIGURATIONS_IDS.NOTIFICATIONS_EMAILS}.title`),
    description: i18next.t(`ConfigurationsSection:${CONFIGURATIONS_IDS.NOTIFICATIONS_EMAILS}.description`),
    name: 'emailsToNotify',
    checkboxName: 'isActive',
    inputName: 'email'
  },
  {
    id: CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS,
    mainTitle: i18next.t(`ConfigurationsMainTitles:${CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS}`),
    Component: RadioGroupForm,
    name: CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS,
    options: OPTIONS,
    onChange: formProps =>
      dispatch(AuthActions.updateUser({ user: mapUpdatedValues(formProps), shouldRedirect: false }))
  },
  {
    id: CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS,
    mainTitle: i18next.t(`ConfigurationsMainTitles:${CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS}`),
    name: CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS,
    Component: ActionsNotifications,
    toggleName: 'isActive',
    checkboxName: 'statesToNotify',
    categories: [
      {
        name: ACTIONS_NOTIFICATIONS_CATEGORIES.ALL_FILES,
        title: i18next.t(`ActionsNotifications:${ACTIONS_NOTIFICATIONS_CATEGORIES.ALL_FILES}.title`),
        description: i18next.t(
          `ActionsNotifications:${ACTIONS_NOTIFICATIONS_CATEGORIES.ALL_FILES}.description`
        ),
        options: ACTIONS_NOTIFICATIONS_OPTIONS
      },
      {
        name: ACTIONS_NOTIFICATIONS_CATEGORIES.FAVOURITE_FILES,
        title: i18next.t(`ActionsNotifications:${ACTIONS_NOTIFICATIONS_CATEGORIES.FAVOURITE_FILES}.title`),
        description: i18next.t(
          `ActionsNotifications:${ACTIONS_NOTIFICATIONS_CATEGORIES.FAVOURITE_FILES}.description`
        ),
        options: ACTIONS_NOTIFICATIONS_OPTIONS
      }
    ]
  }
];
