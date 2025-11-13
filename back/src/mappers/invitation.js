export const mapInviteId = ({ email, role, inviteId }) => ({ email, role, uuid: inviteId });

export const mapInviteIds = invitations => invitations.map(mapInviteId);
