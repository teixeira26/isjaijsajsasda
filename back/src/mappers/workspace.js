import { MEMBER_PROPERTIES } from '#constants/workspace.js';
import { getFullName, getRoleValue } from '#models/users.js';
import { inviteIdHasNotExpired } from '#validations/workspace.js';

export const mapWorkspace = ({
  _id,
  name,
  picture,
  owner,
  members,
  subscriptionStatus,
  importedCases,
  pendingCases,
  leaveNoteCases,
  publicCases,
  maxCases,
  freeTrialEndDate,
  subscription
}) => ({
  id: _id,
  name,
  picture,
  owner,
  members,
  subscriptionStatus,
  freeTrialEndDate,
  importedCases,
  pendingCases,
  publicCases,
  leaveNoteCases,
  maxCases,
  mercadoPagoSubscription: subscription?.toObject?.() || {}
});

export const mapMember = ({ _id, role: { type }, name, surname, email, lastLogin, picture }) => ({
  id: _id,
  role: type,
  name,
  surname,
  email,
  lastLogin,
  picture
});

export const mapMembers = members => members.map(mapMember);

const sortByAsc = sortByParam =>
  ({
    [MEMBER_PROPERTIES.NAME]: (memberA, memberB) => getFullName(memberA).localeCompare(getFullName(memberB)),
    [MEMBER_PROPERTIES.ROLE]: (memberA, memberB) => getRoleValue(memberA.role) - getRoleValue(memberB.role),
    [MEMBER_PROPERTIES.LAST_LOGIN]: (memberA, memberB) => memberA.lastLogin - memberB.lastLogin
  }[sortByParam]);

const sortByDesc = sortByParam =>
  ({
    [MEMBER_PROPERTIES.NAME]: (memberA, memberB) => getFullName(memberB).localeCompare(getFullName(memberA)),
    [MEMBER_PROPERTIES.ROLE]: (memberA, memberB) => getRoleValue(memberB.role) - getRoleValue(memberA.role),
    [MEMBER_PROPERTIES.LAST_LOGIN]: (memberA, memberB) => memberB.lastLogin - memberA.lastLogin
  }[sortByParam]);

const sortMembers = (members, sortByParam, sortDirection) =>
  [...members].sort(sortDirection === '1' ? sortByDesc(sortByParam) : sortByAsc(sortByParam));

const filterMembers = (members, filterRegex) =>
  members.filter(({ name, surname }) => new RegExp(filterRegex, 'i').test(`${name} ${surname}`));

export const sortOrFilterMembers = (members, query) => {
  const sortQuery = query?.sort && Object.entries(query?.sort)[0];
  const filterRegex = query?.filter?.and?.[0]?.or?.[0]?.name?.regex;
  const sortedMembers = sortQuery?.[0] ? sortMembers(members, sortQuery[0], sortQuery[1]) : members;
  return filterRegex ? filterMembers(sortedMembers, filterRegex) : sortedMembers;
};

export const mapInvitation = ({ uuid, email, role, createdAt }) => ({
  id: uuid,
  email,
  role,
  isExpired: !inviteIdHasNotExpired({ createdAt }),
  isInvitation: true
});

export const mapInvitations = invitations => invitations.map(mapInvitation);

export const mapAssignee = ({ _id, ...assignee }) => ({ id: _id, ...assignee });

export const mapAssignees = assignees =>
  assignees.map(assignee => mapAssignee(assignee?.toObject?.() || assignee));
