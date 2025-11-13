import { parsePhoneNumber } from 'libphonenumber-js';

import { fromBase64 } from '#utils/string';

const parseNumber = number => {
  if (!number) {
    return '';
  }
  try {
    return parsePhoneNumber(number, { defaultCountry: 'AR' }).number;
  } catch (e) {
    return '';
  }
};

export const mapLawyerToOnboarding = ({ name, surname, phone, email, province, country }) => ({
  name,
  surname,
  phone: phone ? parseNumber(phone) : '',
  emailsToNotify: [email],
  province,
  country
});

export const mapPJNDefaultCredentials = user => {
  const roleFields = user?.role?.roleFields;

  return {
    username: roleFields?.systemsCredentials?.pjn?.username || roleFields?.cuit,
    password:
      roleFields?.systemsCredentials?.pjn?.password &&
      fromBase64(roleFields?.systemsCredentials?.pjn?.password)
  };
};
