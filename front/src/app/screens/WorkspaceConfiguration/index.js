import i18next from 'i18next';

import AbandonWorkspaceModal from '../Workspace/components/Modals/AbandonWorkspaceModal';

import BackButton from '#components/BackButton';

import WorkspaceInformation from './components/WorkspaceInformation';
import ChangeNameModal from './components/Modals/ChangeNameModal';
import DeleteWorkspaceModal from './components/Modals/DeleteWorkspaceModal';
import CreateWorkspaceModal from './components/Modals/CreateWorkspaceModal';

function WorkspaceConfiguration() {
  return (
    <>
      <div className="px-14 py-6">
        <BackButton />
        <div className="my-8 flex h-full w-full flex-col items-start justify-evenly">
          <div className="my-8">
            <h className="relative font-barlow text-2xl font-bold leading-6 text-neutral-500 after:absolute after:-bottom-1 after:left-0 after:h-1 after:w-11 after:bg-primary-200">
              {`${i18next.t('Workspace:title')} / `}
            </h>
            <h className="relative font-barlow text-2xl font-bold leading-6">
              {i18next.t('WorkspaceConfiguration:title')}
            </h>
          </div>
          <WorkspaceInformation />
        </div>
      </div>
      <ChangeNameModal />
      <AbandonWorkspaceModal />
      <DeleteWorkspaceModal />
      <CreateWorkspaceModal />
    </>
  );
}

export default WorkspaceConfiguration;
