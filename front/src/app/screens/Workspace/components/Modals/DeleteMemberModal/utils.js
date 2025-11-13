import i18next from 'i18next';

import { isExpired } from '#models/workspace';

export const getModalData = ({ invitationStatus, deleteInvitation, deleteMember, name, email }) =>
  isExpired(invitationStatus)
    ? {
        key: 'deleteInvitation',
        onDelete: deleteInvitation,
        member: `${email}`,
        description: i18next.t('WorkspaceModal:deleteInvitationDescription'),
        title: i18next.t('WorkspaceModal:deleteInvitationModalTitle')
      }
    : {
        key: 'deleteMember',
        onDelete: deleteMember,
        member: `${name} (${email})`,
        description: i18next.t('WorkspaceModal:deleteModalDescription'),
        title: i18next.t('WorkspaceModal:deleteModalTitle')
      };
