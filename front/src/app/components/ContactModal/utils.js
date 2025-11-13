import { formatPhoneNumber, getCleanedPhoneNumber } from '@Zerf-dev/utils';

import emailButtonIcon from '#assets/email-button.svg';
import whatsappButtonIcon from '#assets/whatsapp-button.svg';

const getPhoneField = user =>
  user?.phone
    ? [
        {
          name: 'phone',
          icon: whatsappButtonIcon,
          data: getCleanedPhoneNumber(user?.phone),
          transformationToDisplayData: formatPhoneNumber
        }
      ]
    : [];

export const getContactFields = user => [
  ...getPhoneField(user),
  {
    name: 'email',
    icon: emailButtonIcon,
    data: user?.email
  }
];
