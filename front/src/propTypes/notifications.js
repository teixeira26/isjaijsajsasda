/* eslint-disable id-length */
import { arrayOf, bool, string } from 'prop-types';

export const notification = {
  id: string,
  date: string,
  number: string,
  cover: string,
  pdfUrl: string,
  pdfWasOpened: bool
};

export const particularNotificationConfigPropType = {
  cardNotificationIsActive: bool,
  actionNotificationsStatesToNotify: arrayOf(string)
};
