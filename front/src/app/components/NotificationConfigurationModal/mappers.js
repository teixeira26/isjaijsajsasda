/* eslint-disable id-length */
import { cardsNotificationsisActive } from '#models/notifications';

const mapStatesToNotifyFromGeneralConfig = (actionsNotifications, isFavorite) =>
  (isFavorite
    ? actionsNotifications?.favouriteFiles?.isActive && actionsNotifications?.favouriteFiles?.statesToNotify
    : actionsNotifications?.allFiles?.isActive && actionsNotifications?.allFiles?.statesToNotify) || [];

export const mapGeneralNotificationsConfig = (generalNotificationConfig, isFavorite) => {
  const cardsNotifications = generalNotificationConfig?.cardsNotifications;
  const actionsNotifications = generalNotificationConfig?.actionsNotifications;
  return {
    cardNotificationIsActive: cardsNotificationsisActive(cardsNotifications, isFavorite),
    actionNotificationsStatesToNotify: mapStatesToNotifyFromGeneralConfig(actionsNotifications, isFavorite),
    leaveNoteNotificationIsActive: generalNotificationConfig?.leaveNoteNotificationIsActive
  };
};
