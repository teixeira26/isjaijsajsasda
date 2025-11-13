import { useDispatch, useSelector } from 'react-redux';
import { string } from 'prop-types';
import { v4 as uuidv4 } from 'uuid';
import i18next from 'i18next';

import Row from '#components/Row';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import WorkspaceActions from '#redux/Workspace/actions';
import { useUbuntuToast } from '#hooks/useUbuntuToast';

import { getMemberRowItemsWithActions } from './utils';

function MemberRow({ id, role, color, invitationStatus, name, email, connection, ...rowProps }) {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const { openModalWithData: openDeleteMemberModal } = useModal(MODALS.DELETE_MEMBER_MODAL);
  const { openModalWithData: openEditMemberModal } = useModal(MODALS.EDIT_MEMBER_MODAL);

  const { showToast: showResendToast } = useUbuntuToast({
    title: i18next.t('Workspace:successResendToast')
  });

  const handleDelete = () => openDeleteMemberModal({ id, name, email, invitationStatus });

  const handleEdit = () => openEditMemberModal({ id, name, email, role });

  const handleSend = () => {
    const inviteIds = [{ email, role, inviteId: uuidv4() }];
    dispatch(WorkspaceActions.inviteToWorkspace({ inviteIds }, showResendToast));
  };
  const rowItems = getMemberRowItemsWithActions({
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
  });
  return <Row id={id} rowItems={rowItems} dataRowId={id} {...rowProps} />;
}

MemberRow.propTypes = {
  color: string,
  connection: string,
  email: string,
  id: string,
  invitationStatus: string,
  name: string,
  role: string
};

export default MemberRow;
