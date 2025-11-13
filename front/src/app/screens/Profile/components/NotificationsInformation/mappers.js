import { CONFIGURATIONS_IDS } from '#components/NotificationConfigurationModal/constants';
import { cardsNotificationsisActive } from '#models/notifications';

const mapActionsNotifications = actionsNotifications => ({
  isActive: actionsNotifications?.allFiles?.isActive,
  statesToNotify: actionsNotifications?.allFiles?.isActive
    ? actionsNotifications?.allFiles?.statesToNotify
    : []
});

export const mapDefaultValues = ({ emailsToNotify, notificationsConfiguration }) => {
  const actionsNotifications = notificationsConfiguration?.actionsNotifications;
  const cardsNotifications = notificationsConfiguration?.cardsNotifications;
  return {
    emailsToNotify,
    cardsNotifications: cardsNotificationsisActive(cardsNotifications),
    leaveNoteNotificationIsActive: notificationsConfiguration?.leaveNoteNotificationIsActive,
    actionsNotifications: {
      allFiles: mapActionsNotifications(actionsNotifications),
      favouriteFiles: actionsNotifications?.favouriteFiles
    }
  };
};

const createNotificationStructure = notificationConfig => ({
  role: {
    roleFields: {
      notificationsConfiguration: notificationConfig
    }
  }
});

const mapActionsStructure = formProps => {
  const { emailsToNotify, actionsNotifications, ...otherValues } = formProps.getValues();
  return {
    role: {
      roleFields: {
        emailsToNotify,
        notificationsConfiguration: {
          ...otherValues,
          actionsNotifications: {
            allFiles: mapActionsNotifications(actionsNotifications),
            favouriteFiles: actionsNotifications?.favouriteFiles
          }
        }
      }
    }
  };
};

const notificationMappings = {
  [CONFIGURATIONS_IDS.CARDS_NOTIFICATIONS]: value =>
    createNotificationStructure({ cardsNotifications: value }),
  [CONFIGURATIONS_IDS.NOTES_NOTIFICATIONS]: leaveNoteNotificationIsActive =>
    createNotificationStructure({
      leaveNoteNotificationIsActive
    }),
  [CONFIGURATIONS_IDS.ACTIONS_NOTIFICATIONS]: formProps => mapActionsStructure(formProps)
};

export const mapNotification = (type, value) =>
  notificationMappings[type] ? notificationMappings[type](value) : null;
