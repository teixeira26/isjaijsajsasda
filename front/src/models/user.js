import { ARGENTINA_PHONE } from '#constants/regex';

import { isAdmin, isOwner } from './workspace';

export const getFavouriteCases = user => user?.role?.roleFields?.favoriteCases || [];

export const transformRoleFields = data => ({ role: { roleFields: { ...data } } });

export const getUserEmail = currentUser => currentUser?.email;

export const isArgentinianPhoneOrEmpty = phone => !phone || ARGENTINA_PHONE.test(phone);

const getNameFirstLetter = name => {
  const splitName = name?.split(' ');
  return {
    splitName,
    nameFirstLetter: splitName?.[0]?.charAt(0)
  };
};

export const getFullNameFirstLetters = (name, surname) => {
  const { splitName, nameFirstLetter } = getNameFirstLetter(name);
  const lastNameFirstLetter = surname
    ? getNameFirstLetter(surname)?.nameFirstLetter
    : splitName?.[splitName?.length - 1]?.charAt(0);
  return `${nameFirstLetter}${lastNameFirstLetter}`?.toUpperCase();
};

export const hasAssignmentPermissions = (user, credentials) => {
  const hasAssociatedCredentials = credentials?.some(({ id }) => user?.credentials?.includes(id));
  return isOwner(user?.role?.type) || isAdmin(user?.role?.type) || hasAssociatedCredentials;
};

export const isAssignee = (fileAssignees, currentUser) =>
  fileAssignees?.some(({ id: assigneeId }) => assigneeId === currentUser.id);

export const getAssignedCases = (cases, user) =>
  cases?.filter(({ assignees }) => isAssignee(assignees, user)).map(({ id }) => id);
