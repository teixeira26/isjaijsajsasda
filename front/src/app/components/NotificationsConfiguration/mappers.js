export const mapUpdatedValues = formProps => {
  const { emailsToNotify, ...otherValues } = formProps.getValues();
  return {
    role: {
      roleFields: {
        emailsToNotify,
        notificationsConfiguration: otherValues
      }
    }
  };
};

export const mapNotificationConfigValue = value => ({
  role: {
    roleFields: {
      notificationsConfiguration: value
    }
  }
});

export const mapDefaultValues = ({ emailsToNotify, notificationsConfiguration }) => {
  const actionsNotifications = notificationsConfiguration?.actionsNotifications;
  return {
    emailsToNotify,
    cardsNotifications: notificationsConfiguration?.cardsNotifications,
    leaveNoteNotificationIsActive: notificationsConfiguration?.leaveNoteNotificationIsActive,
    actionsNotifications: {
      allFiles: actionsNotifications?.allFiles,
      favouriteFiles: actionsNotifications?.favouriteFiles
    }
  };
};
