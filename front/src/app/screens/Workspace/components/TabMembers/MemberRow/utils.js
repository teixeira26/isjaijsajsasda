import i18next from 'i18next';

import { HEADER_IDS, INVITATION_COLORS, NAME_PENDING } from '../constants';

import { ReactComponent as Edit } from '#assets/edit.svg';
import { ReactComponent as Delete } from '#assets/delete.svg';
import { ReactComponent as Send } from '#assets/email.svg';
import { ReactComponent as Clock } from '#assets/clock.svg';
import IconButton from '#components/IconButton';
import { ROLES } from '#constants/users';
import { isExpired, isOwner, isPending } from '#models/workspace';

const getInvitationActionButton = (handleEdit, handleSend, invitationStatus) =>
  isExpired(invitationStatus)
    ? {
        child: <Send />,
        onClick: handleSend,
        label: i18next.t('Workspace:send')
      }
    : {
        child: <Edit />,
        onClick: handleEdit,
        label: i18next.t('Workspace:edit')
      };

const actionButtons = (handleEdit, handleDelete, handleSend, invitationStatus) => {
  const { child, onClick, label } = getInvitationActionButton(handleEdit, handleSend, invitationStatus);
  return [
    {
      id: HEADER_IDS.EDIT,
      Component: IconButton,
      label,
      child,
      onClick
    },
    {
      id: HEADER_IDS.DELETE,
      Component: IconButton,
      label: i18next.t('Workspace:delete'),
      child: <Delete />,
      onClick: handleDelete
    }
  ];
};

const getClassName = (item, name, color, invitationColor) => {
  const cardStyle = 'text-neutral-700 flex-column flex h-6 items-center justify-center rounded';
  const textStyle = 'text-neutral-700 font-nunito text-sm';

  const fontWeight = item.id === HEADER_IDS.NAME && name === NAME_PENDING ? 'font-bold' : 'font-normal';

  return item.id === HEADER_IDS.ROLE
    ? `w-28 ${cardStyle} ${color}`
    : item.id === HEADER_IDS.CONNECTION && invitationColor
    ? `w-44  font-bold ${textStyle} ${cardStyle} ${invitationColor}`
    : `${textStyle} ${fontWeight}`;
};

const getMemberRowItems = ({ role, color, invitationColor, name, email, connection }) =>
  [
    {
      id: HEADER_IDS.ROLE,
      child: i18next.t(`Workspace:role${role}`),
      itemContainer: 'flex flex-row justify-start text-sm font-bold capitalize'
    },
    {
      id: HEADER_IDS.NAME,
      child: name
    },
    {
      id: HEADER_IDS.EMAIL,
      child: email
    },
    {
      id: HEADER_IDS.CONNECTION,
      child: connection
    }
  ].map(item => ({
    ...item,
    className: getClassName(item, name, color, invitationColor)
  }));

export const getMemberRowItemsWithActions = ({
  id,
  role,
  color,
  name,
  email,
  connection,
  invitationStatus,
  currentUser,
  handleEdit,
  handleDelete,
  handleSend
}) => {
  const invitationColor = INVITATION_COLORS[invitationStatus];
  const generalRowItems = getMemberRowItems({
    role,
    color,
    invitationColor,
    name,
    email,
    connection
  });
  if (isOwner(role) || currentUser?.role.type === ROLES.LAWYER || currentUser?.id === id) {
    return generalRowItems;
  }
  return generalRowItems.concat(
    isPending(invitationStatus)
      ? [
          {},
          {
            id: HEADER_IDS.EDIT,
            Component: IconButton,
            label: NAME_PENDING,
            child: <Clock />
          }
        ]
      : actionButtons(handleEdit, handleDelete, handleSend, invitationStatus)
  );
};
