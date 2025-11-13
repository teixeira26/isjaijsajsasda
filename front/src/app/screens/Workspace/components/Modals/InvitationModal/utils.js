import i18next from 'i18next';

import StyledButton from '#components/StyledButton';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';
import { emailPatternValidation, requiredValidation } from '#utils/validations';
import { INPUT_EMAIL } from '#models/workspace';
import MultipleRoleEmailInput from '#screens/LawyerOnboarding/components/MultipleRoleEmailInput';

import { INVITATION, INVITATION_MEMBER } from './constants';

const checkEmail = (currentEmail, workspaceMembers, checkInvitation) =>
  workspaceMembers.some(member => {
    const isMember = member.email === currentEmail && !member.isExpired;
    return checkInvitation ? isMember && member.isInvitation : isMember;
  });

const getMessageError = (hasPendingInvitation, selfInvitation, alreadyMember) => {
  const { self, pending, member } = INVITATION_MEMBER;
  const message = hasPendingInvitation ? pending : selfInvitation ? self : alreadyMember ? member : null;

  return i18next.t(`WorkspaceModal:${message}Error`);
};

const onEnterEmailsValidation = (currentEmail, workspaceMembers, currentUser) => {
  const hasPendingInvitation = checkEmail(currentEmail, workspaceMembers, true);
  const alreadyMember = checkEmail(currentEmail, workspaceMembers);
  const selfInvitation = currentEmail === currentUser.email;

  const errorMessage = getMessageError(hasPendingInvitation, selfInvitation, alreadyMember);

  return {
    hasError: hasPendingInvitation || alreadyMember || selfInvitation,
    errorMessage
  };
};

export const getFields =
  (workspaceMembers, currentUser) =>
  ({ watch, setError, clearErrors }) => {
    const currentEmail = watch(INPUT_EMAIL);
    return [
      {
        name: INVITATION,
        Component: MultipleRoleEmailInput,
        setError,
        clearErrors,
        onEnterValidation: () => onEnterEmailsValidation(currentEmail, workspaceMembers, currentUser),
        validation: {
          ...requiredValidation(i18next.t('WorkspaceModal:emailRequiredError')),
          ...emailPatternValidation
        }
      }
    ];
  };

export const getButtons = (onClose, loading) => () =>
  [
    {
      key: 'close',
      Component: StyledButton,
      intent: BUTTON_INTENTS.SECONDARY,
      type: 'button',
      className: '!w-full',
      onClick: onClose,
      children: i18next.t('WorkspaceModal:cancel')
    },
    {
      key: 'submit',
      type: 'submit',
      Component: StyledButton,
      className: '!w-full',
      loading,
      children: i18next.t('WorkspaceModal:sendInvitations')
    }
  ];
