import { useDispatch, useSelector } from 'react-redux';

import WorkspaceAccount from '../WorkspaceAccount';
import WorkspaceName from '../WorkspaceName';
import SubscriptionInformation from '../SubscriptionInformation';

import workspaceIcon from '#assets/workspace.svg';
import ProfilePictureContainer from '#components/ProfilePictureContainer';
import { isOwner } from '#models/workspace';
import WorkspaceActions from '#redux/Workspace/actions';

function WorkspaceInformation() {
  const dispatch = useDispatch();
  const currentUser = useSelector(state => state.auth.currentUser);
  const currentWorkspace = useSelector(state => state.workspaces.currentWorkspace);
  const editWorkspacePicture = url => {
    dispatch(WorkspaceActions.editWorkspace({ picture: url, name: currentWorkspace?.name }));
  };

  return (
    <>
      <ProfilePictureContainer
        picture={currentWorkspace?.picture || workspaceIcon}
        updateUser={false}
        onSuccessfulUpload={editWorkspacePicture}
      />
      <div className="w-full">
        <WorkspaceName workspace={currentWorkspace} />
        {isOwner(currentUser?.role?.type) && (
          <>
            <div className="mb-3 w-full border-b border-solid border-neutral-300" />
            <SubscriptionInformation />
          </>
        )}
        <div className="mb-3 w-full border-b border-solid border-neutral-300" />
        <WorkspaceAccount />
      </div>
    </>
  );
}

export default WorkspaceInformation;
