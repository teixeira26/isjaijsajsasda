import { useSelector, useDispatch } from 'react-redux';
import i18next from 'i18next';

import { COLLECTIONS, PAGE_SIZE } from '../../constants';
import NoMembers from '../NoMembers';
import DeleteMemberModal from '../Modals/DeleteMemberModal';
import InvitationModal from '../Modals/InvitationModal';
import EditMemberModal from '../Modals/EditMemberModal';

import { queryBuilder } from '#models/query';
import { ReactComponent as PlusIcon } from '#assets/blue-plus.svg';
import Table from '#components/Table';
import { BUTTON_SIZES } from '#components/StyledButton/constants';
import StyledButton from '#components/StyledButton';
import WorkspaceActions from '#redux/Workspace/actions';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import { isCollaborator } from '#models/workspace';

import { HEADERS, SEARCH_GROUP } from './constants';
import MemberRow from './MemberRow';
import { getMembers } from './utils';

function TabMembers() {
  const dispatch = useDispatch();
  const { membersOfWorkspace: workspaceMembers, membersOfWorkspaceLoading } = useSelector(
    state => state.workspaces
  );
  const currentUser = useSelector(state => state.auth.currentUser);
  const { openModal, isOpen } = useModal(MODALS.INVITE_MEMBER_MODAL);

  const getFiles = (buildedQueries = {}) =>
    dispatch(
      WorkspaceActions.getMembersOfWorkspace({
        ...queryBuilder({
          collection: COLLECTIONS.WORKSPACE,
          ...buildedQueries
        })
      })
    );

  return (
    <>
      <Table
        headValues={HEADERS}
        files={getMembers(workspaceMembers, currentUser)}
        getFiles={getFiles}
        Row={MemberRow}
        emptyComponent={NoMembers}
        searchValues={SEARCH_GROUP}
        extraButtons={() =>
          !isCollaborator(currentUser?.role.type) && (
            <StyledButton className="!w-80" onClick={openModal} Icon={PlusIcon} size={BUTTON_SIZES.SMALL}>
              {i18next.t('Workspace:inviteUsers')}
            </StyledButton>
          )
        }
        pageSize={PAGE_SIZE}
        filterClassName="mb-6"
        tableRowClassName="px-3 grid grid-cols-[140px_400px_300px_240px_40px_40px] justify-around"
        className="m-auto w-[85%] min-w-[850px]"
        itemClassName="flex flex-row justify-start items-center pl-3"
        filesLoading={membersOfWorkspaceLoading}
        name={i18next.t('Workspace:members')}
      />
      <InvitationModal clearErrors={!isOpen} workspaceMembers={workspaceMembers} currentUser={currentUser} />
      <DeleteMemberModal />
      <EditMemberModal />
    </>
  );
}

export default TabMembers;
