import AccountInformation from './components/AccountInformation';
import NotificationsInformation from './components/NotificationsInformation';
import PersonalInformation from './components/PersonalInformation';

export const SECTIONS = [
  {
    id: 'personal',
    Component: PersonalInformation
  },
  {
    id: 'notifications',
    Component: NotificationsInformation
  },
  {
    id: 'account',
    Component: AccountInformation
  }
];
